import { create } from 'zustand';

export interface Recipe {
  id?: number;
  name: string;
  description: string;
  ingredients: string[];
  instructions: string[];
  cookTime: string;
  servings: number;
  difficulty: string;
  cuisine?: string | null;
  dietary?: string[] | null;
  matchScore?: number;
  missingIngredients?: string[];
  sourceUrl?: string | null;
  thumbnail?: string | null;
  createdAt?: string;
}

interface RecipeStore {
  generatedRecipes: Recipe[];
  setGeneratedRecipes: (recipes: Recipe[]) => void;
  selectedRecipe: Recipe | null;
  setSelectedRecipe: (recipe: Recipe | null) => void;
}

export const useRecipeStore = create<RecipeStore>((set) => ({
  generatedRecipes: [],
  setGeneratedRecipes: (recipes) => set({ generatedRecipes: recipes }),
  selectedRecipe: null,
  setSelectedRecipe: (recipe) => set({ selectedRecipe: recipe }),
}));
