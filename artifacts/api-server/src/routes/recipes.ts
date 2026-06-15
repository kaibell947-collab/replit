import { Router, type IRouter } from "express";
import { db, recipesTable, savedRecipesTable, ingredientSearchesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateRecipeBody,
  SearchRecipesBody,
  SaveRecipeBody,
  GetSavedRecipeParams,
  DeleteSavedRecipeParams,
  GetRecipeParams,
  DeleteRecipeParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

// ── Catalog CRUD ────────────────────────────────────────────────────────────

router.get("/recipes", async (_req, res): Promise<void> => {
  const recipes = await db
    .select()
    .from(recipesTable)
    .orderBy(desc(recipesTable.createdAt));
  res.json(recipes);
});

router.post("/recipes", async (req, res): Promise<void> => {
  const parsed = CreateRecipeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [recipe] = await db
    .insert(recipesTable)
    .values({
      name: parsed.data.name,
      description: parsed.data.description,
      ingredients: parsed.data.ingredients,
      instructions: parsed.data.instructions,
      cookTime: parsed.data.cookTime,
      servings: parsed.data.servings,
      difficulty: parsed.data.difficulty,
      cuisine: parsed.data.cuisine ?? null,
      dietary: parsed.data.dietary ?? null,
    })
    .returning();

  res.status(201).json(recipe);
});

router.get("/recipes/search", async (req, res): Promise<void> => {
  const parsed = SearchRecipesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, dietary, cuisine } = parsed.data;
  const userIngredients = ingredients.map((i) => i.toLowerCase().trim());

  // Track ingredient searches
  for (const ingredient of userIngredients) {
    const existing = await db
      .select()
      .from(ingredientSearchesTable)
      .where(eq(ingredientSearchesTable.ingredient, ingredient))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(ingredientSearchesTable)
        .set({ count: existing[0].count + 1, lastSearchedAt: new Date() })
        .where(eq(ingredientSearchesTable.ingredient, ingredient));
    } else {
      await db.insert(ingredientSearchesTable).values({ ingredient, count: 1 });
    }
  }

  let allRecipes = await db.select().from(recipesTable);

  // Filter by dietary preference
  if (dietary) {
    allRecipes = allRecipes.filter(
      (r) => r.dietary && r.dietary.some((d) => d.toLowerCase().includes(dietary.toLowerCase()))
    );
  }

  // Filter by cuisine
  if (cuisine) {
    allRecipes = allRecipes.filter(
      (r) => r.cuisine && r.cuisine.toLowerCase().includes(cuisine.toLowerCase())
    );
  }

  // Score each recipe by ingredient overlap
  const scored = allRecipes.map((recipe) => {
    const recipeIngredients = recipe.ingredients.map((i) =>
      i.toLowerCase().replace(/[^a-z\s]/g, "").trim()
    );

    const matched = recipeIngredients.filter((ri) =>
      userIngredients.some((ui) => ri.includes(ui) || ui.includes(ri.split(" ")[0]))
    );

    const missing = recipe.ingredients.filter((_, idx) => {
      const normalized = recipeIngredients[idx];
      return !userIngredients.some((ui) => normalized.includes(ui) || ui.includes(normalized.split(" ")[0]));
    });

    const matchScore = Math.round((matched.length / recipeIngredients.length) * 100);

    return { ...recipe, matchScore, missingIngredients: missing };
  });

  // Sort by match score, return top results
  const results = scored
    .filter((r) => r.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 8);

  res.json({ recipes: results });
});

router.get("/recipes/saved", async (_req, res): Promise<void> => {
  const recipes = await db
    .select()
    .from(savedRecipesTable)
    .orderBy(desc(savedRecipesTable.savedAt));
  res.json(recipes);
});

router.get("/recipes/saved/:id", async (req, res): Promise<void> => {
  const params = GetSavedRecipeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [recipe] = await db
    .select()
    .from(savedRecipesTable)
    .where(eq(savedRecipesTable.id, params.data.id));
  if (!recipe) {
    res.status(404).json({ error: "Recipe not found" });
    return;
  }
  res.json(recipe);
});

router.delete("/recipes/saved/:id", async (req, res): Promise<void> => {
  const params = DeleteSavedRecipeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(savedRecipesTable)
    .where(eq(savedRecipesTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Recipe not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/recipes/save", async (req, res): Promise<void> => {
  const parsed = SaveRecipeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [saved] = await db
    .insert(savedRecipesTable)
    .values({
      name: parsed.data.name,
      description: parsed.data.description,
      ingredients: parsed.data.ingredients,
      instructions: parsed.data.instructions,
      cookTime: parsed.data.cookTime,
      servings: parsed.data.servings,
      difficulty: parsed.data.difficulty,
      userIngredients: parsed.data.userIngredients ?? [],
    })
    .returning();
  res.status(201).json(saved);
});

router.get("/recipes/popular-ingredients", async (_req, res): Promise<void> => {
  const popular = await db
    .select({ name: ingredientSearchesTable.ingredient, count: ingredientSearchesTable.count })
    .from(ingredientSearchesTable)
    .orderBy(desc(ingredientSearchesTable.count))
    .limit(20);
  res.json(popular);
});

router.get("/recipes/:id", async (req, res): Promise<void> => {
  const params = GetRecipeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [recipe] = await db
    .select()
    .from(recipesTable)
    .where(eq(recipesTable.id, params.data.id));
  if (!recipe) {
    res.status(404).json({ error: "Recipe not found" });
    return;
  }
  res.json(recipe);
});

router.delete("/recipes/:id", async (req, res): Promise<void> => {
  const params = DeleteRecipeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(recipesTable)
    .where(eq(recipesTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Recipe not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
