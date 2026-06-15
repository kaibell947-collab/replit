import { Router, type IRouter } from "express";
import { db, recipesTable, savedRecipesTable, ingredientSearchesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { GoogleGenerativeAI } from "@google/generative-ai";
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

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

// ── AI generation ────────────────────────────────────────────────────────────

router.post("/recipes/generate", async (req, res): Promise<void> => {
  const parsed = GenerateRecipesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, dietary, cuisine } = parsed.data;

  const dietaryText = dietary ? `Dietary preference: ${dietary}.` : "";
  const cuisineText = cuisine ? `Preferred cuisine: ${cuisine}.` : "";

  const prompt = `You are a helpful chef. Given these ingredients: ${ingredients.join(", ")}, suggest 4 creative, practical recipes.

${dietaryText} ${cuisineText}

For each recipe, calculate a matchScore (0-100) based on how many of the user's ingredients are used.
List any additional ingredients the user would need to buy as missingIngredients.

Respond ONLY with valid JSON in this exact format:
{
  "recipes": [
    {
      "name": "Recipe Name",
      "description": "Brief appetizing description in 2 sentences",
      "ingredients": ["ingredient 1 with amount", "ingredient 2 with amount"],
      "instructions": ["Step 1", "Step 2", "Step 3"],
      "cookTime": "25 minutes",
      "servings": 4,
      "difficulty": "Easy",
      "matchScore": 85,
      "missingIngredients": ["ingredient you need to buy"]
    }
  ]
}

Rules:
- difficulty must be exactly "Easy", "Medium", or "Hard"
- matchScore is 0-100 integer
- cookTime is a human-friendly string like "30 minutes" or "1 hour"
- Provide exactly 4 recipes ordered by matchScore descending
- Return ONLY the JSON, no other text`;

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.status(500).json({ error: "Invalid response from AI" });
      return;
    }

    const data = JSON.parse(jsonMatch[0]);
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Failed to generate recipes");
    res.status(500).json({ error: "Failed to generate recipes" });
  }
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

  res.json({ recipes: scored.filter((r) => r.matchScore > 0).sort((a, b) => b.matchScore - a.matchScore).slice(0, 8) });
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
