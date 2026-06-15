import { Router, type IRouter } from "express";
import { db, savedRecipesTable, ingredientSearchesTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import OpenAI from "openai";
import {
  GenerateRecipesBody,
  SaveRecipeBody,
  GetSavedRecipeParams,
  DeleteSavedRecipeParams,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

router.post("/recipes/generate", async (req, res): Promise<void> => {
  const parsed = GenerateRecipesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, dietary, cuisine } = parsed.data;

  // Track ingredient usage
  for (const ingredient of ingredients) {
    const normalized = ingredient.toLowerCase().trim();
    const existing = await db
      .select()
      .from(ingredientSearchesTable)
      .where(eq(ingredientSearchesTable.ingredient, normalized))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(ingredientSearchesTable)
        .set({
          count: existing[0].count + 1,
          lastSearchedAt: new Date(),
        })
        .where(eq(ingredientSearchesTable.ingredient, normalized));
    } else {
      await db.insert(ingredientSearchesTable).values({
        ingredient: normalized,
        count: 1,
      });
    }
  }

  const dietaryText = dietary ? `Dietary preference: ${dietary}.` : "";
  const cuisineText = cuisine ? `Preferred cuisine: ${cuisine}.` : "";

  const prompt = `You are a helpful chef. Given these ingredients: ${ingredients.join(", ")}, suggest 4 creative, practical recipes.

${dietaryText} ${cuisineText}

For each recipe, calculate a matchScore (0-100) based on how many of the user's ingredients are used.
List any missing ingredients the user would need to buy.

Respond ONLY with valid JSON in this exact format:
{
  "recipes": [
    {
      "name": "Recipe Name",
      "description": "Brief appetizing description (2 sentences)",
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
- Provide exactly 4 recipes
- Order by matchScore descending`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 3000,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      res.status(500).json({ error: "No response from AI" });
      return;
    }

    const data = JSON.parse(content);
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Failed to generate recipes");
    res.status(500).json({ error: "Failed to generate recipes" });
  }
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
    .select({
      name: ingredientSearchesTable.ingredient,
      count: ingredientSearchesTable.count,
    })
    .from(ingredientSearchesTable)
    .orderBy(desc(ingredientSearchesTable.count))
    .limit(20);

  res.json(popular);
});

export default router;
