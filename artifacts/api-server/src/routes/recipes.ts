import { Router, type IRouter } from "express";
import { db, recipesTable, savedRecipesTable, ingredientSearchesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  GenerateRecipesBody,
  CreateRecipeBody,
  SearchRecipesBody,
  SaveRecipeBody,
  GetSavedRecipeParams,
  DeleteSavedRecipeParams,
  GetRecipeParams,
  DeleteRecipeParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const MEALDB_BASE = "https://www.themealdb.com/api/json/v1/1";

// ── TheMealDB helpers ─────────────────────────────────────────────────────────

interface MealSummary {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
}

interface MealDetail extends MealSummary {
  strCategory: string;
  strArea: string;
  strInstructions: string;
  strSource: string | null;
  strYoutube: string | null;
  [key: string]: string | null | undefined;
}

async function getRandomMeals(count: number): Promise<MealSummary[]> {
  const fetches = Array.from({ length: count }, () =>
    fetch(`${MEALDB_BASE}/random.php`)
      .then(r => r.json() as Promise<{ meals: MealDetail[] | null }>)
      .then(d => d.meals?.[0] ?? null)
      .catch(() => null)
  );
  const results = await Promise.all(fetches);
  const seen = new Set<string>();
  return results
    .filter((m): m is MealDetail => m !== null)
    .filter(m => { if (seen.has(m.idMeal)) return false; seen.add(m.idMeal); return true; });
}

async function filterByArea(area: string): Promise<MealSummary[]> {
  try {
    const res = await fetch(`${MEALDB_BASE}/filter.php?a=${encodeURIComponent(area)}`);
    const data = await res.json() as { meals: MealSummary[] | null };
    return data.meals ?? [];
  } catch {
    return [];
  }
}

async function filterByIngredient(ingredient: string): Promise<MealSummary[]> {
  try {
    const url = `${MEALDB_BASE}/filter.php?i=${encodeURIComponent(ingredient)}`;
    const res = await fetch(url);
    const data = await res.json() as { meals: MealSummary[] | null };
    return data.meals ?? [];
  } catch {
    return [];
  }
}

async function getMealById(id: string): Promise<MealDetail | null> {
  try {
    const res = await fetch(`${MEALDB_BASE}/lookup.php?i=${id}`);
    const data = await res.json() as { meals: MealDetail[] | null };
    return data.meals?.[0] ?? null;
  } catch {
    return null;
  }
}

function extractIngredients(meal: MealDetail): string[] {
  const list: string[] = [];
  for (let i = 1; i <= 20; i++) {
    const ing = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (ing && ing.trim()) {
      const m = measure?.trim() ?? "";
      list.push(m ? `${m} ${ing.trim()}` : ing.trim());
    }
  }
  return list;
}

function parseInstructions(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map(s => s.replace(/^\s*\d+[.)]\s*/, "").trim())
    .filter(s => s.length > 5)
    .slice(0, 20);
}

function estimateDifficulty(instructions: string[]): "Easy" | "Medium" | "Hard" {
  if (instructions.length <= 5) return "Easy";
  if (instructions.length <= 10) return "Medium";
  return "Hard";
}

function estimateCookTime(instructions: string[]): string {
  const text = instructions.join(" ").toLowerCase();
  const match = text.match(/(\d+)\s*(hour|minute|hr|min)/i);
  if (!match) return instructions.length <= 5 ? "30 minutes" : instructions.length <= 10 ? "45 minutes" : "1 hour";
  const n = parseInt(match[1]);
  const unit = match[2].toLowerCase();
  return unit.startsWith("h") ? `${n} hour${n > 1 ? "s" : ""}` : `${n} minutes`;
}

function getDescription(instructions: string): string {
  const sentences = instructions.split(/[.!?]/).map(s => s.trim()).filter(s => s.length > 10);
  return sentences.slice(0, 2).join(". ") + (sentences.length >= 2 ? "." : "");
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Web recipe search ────────────────────────────────────────────────────────

router.post("/recipes/generate", async (req, res): Promise<void> => {
  const parsed = GenerateRecipesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, dietary, cuisine } = parsed.data;
  const userIngredients = (ingredients ?? []).map(i => i.toLowerCase().trim());

  const cuisineAreaMap: Record<string, string[]> = {
    mediterranean: ["Greek", "Spanish", "Moroccan", "Turkish", "Tunisian", "Portuguese", "Egyptian"],
    british:       ["British", "Irish"],
    italian:       ["Italian"],
    mexican:       ["Mexican"],
    chinese:       ["Chinese"],
    japanese:      ["Japanese"],
    greek:         ["Greek"],
    thai:          ["Thai"],
    spanish:       ["Spanish"],
    turkish:       ["Turkish"],
    vietnamese:    ["Vietnamese"],
    jamaican:      ["Jamaican"],
  };

  const dietaryExclusionMap: Record<string, string[]> = {
    vegetarian:    ["beef", "chicken", "pork", "lamb", "fish", "salmon", "tuna", "shrimp", "prawn", "bacon", "ham", "sausage", "turkey", "duck", "veal", "venison", "anchov", "mince", "steak", "chorizo", "pepperoni", "lard"],
    vegan:         ["beef", "chicken", "pork", "lamb", "fish", "salmon", "tuna", "shrimp", "prawn", "bacon", "ham", "sausage", "turkey", "duck", "veal", "venison", "anchov", "mince", "steak", "chorizo", "pepperoni", "lard", "milk", "cream", "butter", "cheese", "egg", "honey", "yogurt", "mayonnaise", "ghee"],
    "gluten-free": ["flour", "wheat", "bread", "pasta", "barley", "rye", "semolina", "couscous", "breadcrumb", "soy sauce", "noodle"],
    keto:          ["flour", "sugar", "bread", "pasta", "rice", "potato", "oat", "corn", "honey", "syrup", "bean", "lentil", "chickpea"],
    paleo:         ["flour", "sugar", "bread", "pasta", "rice", "oat", "corn", "bean", "lentil", "chickpea", "peanut", "soy", "dairy", "milk", "cheese", "butter", "cream"],
  };

  // When no ingredients supplied, fetch by area or random
  if (userIngredients.length === 0) {
    let summaries: MealSummary[];

    if (cuisine && cuisine !== "any") {
      const areas = cuisineAreaMap[cuisine.toLowerCase()] ?? [cuisine];
      const areaMeals = await Promise.all(areas.map(filterByArea));
      const seen = new Set<string>();
      const merged: MealSummary[] = [];
      for (const meals of areaMeals) {
        for (const m of meals) {
          if (!seen.has(m.idMeal)) { seen.add(m.idMeal); merged.push(m); }
        }
      }
      summaries = shuffle(merged);
    } else {
      // No cuisine filter — use random endpoint
      const randomMeals = await getRandomMeals(20);
      summaries = randomMeals.map(m => ({ idMeal: m.idMeal, strMeal: m.strMeal, strMealThumb: m.strMealThumb }));
    }

    // Fetch full details for up to 16 candidates
    const detailResults = await Promise.all(summaries.slice(0, 20).map(s => getMealById(s.idMeal)));
    let detailed = detailResults.filter((d): d is MealDetail => d !== null);

    if (dietary && dietary !== "none") {
      const excluded = dietaryExclusionMap[dietary.toLowerCase()];
      if (excluded) {
        const filteredD = detailed.filter(d => {
          const ings = extractIngredients(d).map(i => i.toLowerCase());
          return !excluded.some(bad => ings.some(ing => ing.includes(bad)));
        });
        if (filteredD.length > 0) detailed = filteredD;
      }
    }

    const recipes = detailed.slice(0, 16).map(detail => {
      const recipeIngredients = extractIngredients(detail);
      const instructions = parseInstructions(detail.strInstructions);
      return {
        name: detail.strMeal,
        description: getDescription(detail.strInstructions),
        ingredients: recipeIngredients,
        instructions,
        cookTime: estimateCookTime(instructions),
        difficulty: estimateDifficulty(instructions),
        servings: 4,
        cuisine: detail.strArea || "International",
        matchScore: 0,
        missingIngredients: recipeIngredients,
        thumbnail: detail.strMealThumb,
        sourceUrl: detail.strSource ?? detail.strYoutube ?? undefined,
      };
    });
    res.json({ recipes });
    return;
  }

  let detailed: { detail: MealDetail; count: number }[];

  if (cuisine && cuisine !== "any") {
    // Area-first: get all meals for the chosen cuisine, score by ingredient overlap
    const areas = cuisineAreaMap[cuisine.toLowerCase()] ?? [cuisine];
    const areaMealLists = await Promise.all(areas.map(filterByArea));
    const areaMeals: MealSummary[] = [];
    const seen = new Set<string>();
    for (const list of areaMealLists) {
      for (const m of list) {
        if (!seen.has(m.idMeal)) { seen.add(m.idMeal); areaMeals.push(m); }
      }
    }

    if (areaMeals.length === 0) {
      res.json({ recipes: [] });
      return;
    }

    // Score area meals by ingredient overlap using ingredient search results
    const results = await Promise.all(userIngredients.map(filterByIngredient));
    const ingredientHits = new Map<string, number>();
    results.forEach(meals => {
      meals.forEach(m => ingredientHits.set(m.idMeal, (ingredientHits.get(m.idMeal) ?? 0) + 1));
    });

    // Sort area meals: ingredient matches first, then shuffle the rest
    const scored = areaMeals.map(m => ({ meal: m, count: ingredientHits.get(m.idMeal) ?? 0 }));
    const withMatches = shuffle(scored.filter(x => x.count > 0)).sort((a, b) => b.count - a.count);
    const withoutMatches = shuffle(scored.filter(x => x.count === 0));
    const candidates = [...withMatches, ...withoutMatches].slice(0, 20);

    const detailResults = await Promise.all(candidates.map(c => getMealById(c.meal.idMeal)));
    detailed = detailResults
      .map((d, i) => ({ detail: d, count: candidates[i].count }))
      .filter((x): x is { detail: MealDetail; count: number } => x.detail !== null);
  } else {
    // No cuisine — ingredient-only search
    const results = await Promise.all(userIngredients.map(filterByIngredient));
    const scoreMap = new Map<string, { meal: MealSummary; count: number }>();
    results.forEach(meals => {
      meals.forEach(meal => {
        const existing = scoreMap.get(meal.idMeal);
        if (existing) existing.count++;
        else scoreMap.set(meal.idMeal, { meal, count: 1 });
      });
    });

    let candidates = shuffle(Array.from(scoreMap.values()))
      .sort((a, b) => b.count - a.count)
      .slice(0, 16);

    if (candidates.length === 0 && results[0]?.length > 0) {
      candidates = shuffle(results[0]).slice(0, 16).map(meal => ({ meal, count: 1 }));
    }

    if (candidates.length === 0) {
      res.json({ recipes: [] });
      return;
    }

    const detailResults = await Promise.all(candidates.map(c => getMealById(c.meal.idMeal)));
    detailed = detailResults
      .map((d, i) => ({ detail: d, count: candidates[i].count }))
      .filter((x): x is { detail: MealDetail; count: number } => x.detail !== null);
  }

  if (dietary && dietary !== "none") {
    const excluded = dietaryExclusionMap[dietary.toLowerCase()];
    if (excluded) {
      const filteredD = detailed.filter(x => {
        const ings = extractIngredients(x.detail).map(i => i.toLowerCase());
        return !excluded.some(bad => ings.some(ing => ing.includes(bad)));
      });
      if (filteredD.length > 0) detailed = filteredD;
    }
  }

  // Build response
  const recipes = detailed.slice(0, 16).map(({ detail, count }) => {
    const recipeIngredients = extractIngredients(detail);
    const instructions = parseInstructions(detail.strInstructions);

    // Calculate which user ingredients are used and which are missing
    const normalizedRecipeIngs = recipeIngredients.map(i => i.toLowerCase());
    const missing = recipeIngredients.filter(ri => {
      const riNorm = ri.toLowerCase();
      return !userIngredients.some(ui => riNorm.includes(ui) || ui.includes(ri.split(" ").pop()!.toLowerCase()));
    });

    const matchScore = Math.min(100, Math.round((count / userIngredients.length) * 100));

    return {
      name: detail.strMeal,
      description: getDescription(detail.strInstructions),
      ingredients: recipeIngredients,
      instructions,
      cookTime: estimateCookTime(instructions),
      servings: 4,
      difficulty: estimateDifficulty(instructions),
      matchScore,
      missingIngredients: missing,
      sourceUrl: detail.strSource ?? null,
      thumbnail: detail.strMealThumb ?? null,
      cuisine: detail.strArea ?? null,
    };
  });

  res.json({ recipes });
});

// ── Browse all TheMealDB meals ───────────────────────────────────────────────

const BROWSE_AREAS = [
  "British", "Irish", "Chinese", "Greek", "Italian", "Jamaican",
  "Japanese", "Spanish", "Moroccan", "Turkish", "Tunisian", "Portuguese",
  "Egyptian", "Mexican", "Thai", "Vietnamese",
];

// Synonym map — each key expands to a list of terms to search
const SYNONYMS: Record<string, string[]> = {
  shrimp:         ["shrimp", "prawn"],
  prawn:          ["prawn", "shrimp"],
  eggplant:       ["aubergine", "eggplant"],
  aubergine:      ["aubergine", "eggplant"],
  zucchini:       ["courgette", "zucchini"],
  courgette:      ["courgette", "zucchini"],
  cilantro:       ["coriander", "cilantro"],
  coriander:      ["coriander", "cilantro"],
  mince:          ["mince", "ground beef"],
  "ground beef":  ["ground beef", "mince"],
  "bell pepper":  ["pepper", "capsicum", "bell pepper"],
  capsicum:       ["capsicum", "pepper", "bell pepper"],
  "spring onion": ["spring onion", "scallion", "green onion"],
  scallion:       ["scallion", "spring onion", "green onion"],
  "green onion":  ["green onion", "scallion", "spring onion"],
  chickpea:       ["chickpea", "garbanzo"],
  garbanzo:       ["garbanzo", "chickpea"],
  fries:          ["fries", "chips"],
  chips:          ["chips", "fries"],
  "heavy cream":  ["heavy cream", "double cream", "cream"],
  "double cream": ["double cream", "heavy cream", "cream"],
  cookie:         ["cookie", "biscuit"],
  biscuit:        ["biscuit", "cookie"],
  pork:           ["pork", "bacon", "ham"],
  steak:          ["steak", "beef"],
  lamb:           ["lamb", "mutton"],
  mutton:         ["mutton", "lamb"],
  salmon:         ["salmon", "fish"],
  tuna:           ["tuna", "fish"],
  noodle:         ["noodle", "pasta"],
  pasta:          ["pasta", "noodle"],
  yam:            ["yam", "sweet potato"],
  "sweet potato": ["sweet potato", "yam"],
};

async function searchByName(term: string): Promise<MealSummary[]> {
  try {
    const res = await fetch(`${MEALDB_BASE}/search.php?s=${encodeURIComponent(term)}`);
    const data = await res.json() as { meals: MealSummary[] | null };
    return data.meals ?? [];
  } catch {
    return [];
  }
}

// In-memory cache for browse meal list
let browseCache: (MealSummary & { strArea: string })[] | null = null;
let browseCacheTime = 0;
const BROWSE_CACHE_TTL = 30 * 60 * 1000;

async function getBrowseMeals(): Promise<(MealSummary & { strArea: string })[]> {
  if (browseCache && Date.now() - browseCacheTime < BROWSE_CACHE_TTL) return browseCache;
  const areaResults = await Promise.all(
    BROWSE_AREAS.map(async area => {
      const meals = await filterByArea(area);
      return meals.map(m => ({ ...m, strArea: area }));
    })
  );
  const seen = new Set<string>();
  const all: (MealSummary & { strArea: string })[] = [];
  for (const list of areaResults) {
    for (const m of list) {
      if (!seen.has(m.idMeal)) { seen.add(m.idMeal); all.push(m); }
    }
  }
  browseCache = all;
  browseCacheTime = Date.now();
  return all;
}

router.get("/recipes/browse", async (_req, res): Promise<void> => {
  res.json({ meals: await getBrowseMeals() });
});

// Must be before /:id so "search" isn't treated as an id
router.get("/recipes/browse/search", async (req, res): Promise<void> => {
  const q = ((req.query.q as string) ?? "").trim().toLowerCase();

  const known = await getBrowseMeals();
  if (!q) { res.json({ meals: known }); return; }

  const knownMap = new Map(known.map(m => [m.idMeal, m]));

  // Expand synonyms
  const terms = new Set<string>([q]);
  (SYNONYMS[q] ?? []).forEach(s => terms.add(s));
  // Also add individual words of multi-word queries
  q.split(/\s+/).forEach(w => { if (w.length > 2) terms.add(w); });

  // Search TheMealDB by name and by ingredient for every term in parallel
  const allFetches = [...terms].flatMap(term => [
    searchByName(term),
    filterByIngredient(term),
  ]);
  const results = await Promise.all(allFetches);

  const seen = new Set<string>();
  const matched: (MealSummary & { strArea: string })[] = [];
  for (const list of results) {
    for (const m of list) {
      if (!seen.has(m.idMeal)) {
        seen.add(m.idMeal);
        const known_meal = knownMap.get(m.idMeal);
        if (known_meal) matched.push(known_meal);
      }
    }
  }

  res.json({ meals: matched });
});

router.get("/recipes/browse/:id", async (req, res): Promise<void> => {
  const meal = await getMealById(req.params.id);
  if (!meal) { res.status(404).json({ error: "Meal not found" }); return; }

  const ingredients = extractIngredients(meal);
  const instructions = parseInstructions(meal.strInstructions);

  res.json({
    name: meal.strMeal,
    description: getDescription(meal.strInstructions),
    ingredients,
    instructions,
    cookTime: estimateCookTime(instructions),
    servings: 4,
    difficulty: estimateDifficulty(instructions),
    cuisine: meal.strArea ?? null,
    thumbnail: meal.strMealThumb ?? null,
    sourceUrl: meal.strSource ?? null,
    missingIngredients: [],
  });
});

// ── Catalog CRUD ────────────────────────────────────────────────────────────

router.get("/recipes", async (_req, res): Promise<void> => {
  const recipes = await db.select().from(recipesTable).orderBy(desc(recipesTable.createdAt));
  res.json(recipes);
});

router.post("/recipes", async (req, res): Promise<void> => {
  const parsed = CreateRecipeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [recipe] = await db.insert(recipesTable).values({
    name: parsed.data.name,
    description: parsed.data.description,
    ingredients: parsed.data.ingredients,
    instructions: parsed.data.instructions,
    cookTime: parsed.data.cookTime,
    servings: parsed.data.servings,
    difficulty: parsed.data.difficulty,
    cuisine: parsed.data.cuisine ?? null,
    dietary: parsed.data.dietary ?? null,
  }).returning();
  res.status(201).json(recipe);
});

router.post("/recipes/search", async (req, res): Promise<void> => {
  const parsed = SearchRecipesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { ingredients, dietary, cuisine } = parsed.data;
  const userIngredients = ingredients.map((i) => i.toLowerCase().trim());

  for (const ingredient of userIngredients) {
    const existing = await db.select().from(ingredientSearchesTable).where(eq(ingredientSearchesTable.ingredient, ingredient)).limit(1);
    if (existing.length > 0) {
      await db.update(ingredientSearchesTable).set({ count: existing[0].count + 1, lastSearchedAt: new Date() }).where(eq(ingredientSearchesTable.ingredient, ingredient));
    } else {
      await db.insert(ingredientSearchesTable).values({ ingredient, count: 1 });
    }
  }

  let allRecipes = await db.select().from(recipesTable);
  if (dietary) allRecipes = allRecipes.filter((r) => r.dietary?.some((d) => d.toLowerCase().includes(dietary.toLowerCase())));
  if (cuisine) allRecipes = allRecipes.filter((r) => r.cuisine?.toLowerCase().includes(cuisine.toLowerCase()));

  const scored = allRecipes.map((recipe) => {
    const recipeIngredients = recipe.ingredients.map((i) => i.toLowerCase().replace(/[^a-z\s]/g, "").trim());
    const matched = recipeIngredients.filter((ri) => userIngredients.some((ui) => ri.includes(ui) || ui.includes(ri.split(" ")[0])));
    const missing = recipe.ingredients.filter((_, idx) => {
      const normalized = recipeIngredients[idx];
      return !userIngredients.some((ui) => normalized.includes(ui) || ui.includes(normalized.split(" ")[0]));
    });
    return { ...recipe, matchScore: Math.round((matched.length / recipeIngredients.length) * 100), missingIngredients: missing };
  });

  res.json({ recipes: scored.filter((r) => r.matchScore > 0).sort((a, b) => b.matchScore - a.matchScore).slice(0, 16) });
});

router.get("/recipes/saved", async (_req, res): Promise<void> => {
  const recipes = await db.select().from(savedRecipesTable).orderBy(desc(savedRecipesTable.savedAt));
  res.json(recipes);
});

router.get("/recipes/saved/:id", async (req, res): Promise<void> => {
  const params = GetSavedRecipeParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [recipe] = await db.select().from(savedRecipesTable).where(eq(savedRecipesTable.id, params.data.id));
  if (!recipe) { res.status(404).json({ error: "Recipe not found" }); return; }
  res.json(recipe);
});

router.delete("/recipes/saved/:id", async (req, res): Promise<void> => {
  const params = DeleteSavedRecipeParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [deleted] = await db.delete(savedRecipesTable).where(eq(savedRecipesTable.id, params.data.id)).returning();
  if (!deleted) { res.status(404).json({ error: "Recipe not found" }); return; }
  res.sendStatus(204);
});

router.post("/recipes/save", async (req, res): Promise<void> => {
  const parsed = SaveRecipeBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [saved] = await db.insert(savedRecipesTable).values({
    name: parsed.data.name,
    description: parsed.data.description,
    ingredients: parsed.data.ingredients,
    instructions: parsed.data.instructions,
    cookTime: parsed.data.cookTime,
    servings: parsed.data.servings,
    difficulty: parsed.data.difficulty,
    userIngredients: parsed.data.userIngredients ?? [],
  }).returning();
  res.status(201).json(saved);
});

router.get("/recipes/popular-ingredients", async (_req, res): Promise<void> => {
  const popular = await db.select({ name: ingredientSearchesTable.ingredient, count: ingredientSearchesTable.count }).from(ingredientSearchesTable).orderBy(desc(ingredientSearchesTable.count)).limit(20);
  res.json(popular);
});

router.get("/recipes/:id", async (req, res): Promise<void> => {
  const params = GetRecipeParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [recipe] = await db.select().from(recipesTable).where(eq(recipesTable.id, params.data.id));
  if (!recipe) { res.status(404).json({ error: "Recipe not found" }); return; }
  res.json(recipe);
});

router.delete("/recipes/:id", async (req, res): Promise<void> => {
  const params = DeleteRecipeParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [deleted] = await db.delete(recipesTable).where(eq(recipesTable.id, params.data.id)).returning();
  if (!deleted) { res.status(404).json({ error: "Recipe not found" }); return; }
  res.sendStatus(204);
});

export default router;
