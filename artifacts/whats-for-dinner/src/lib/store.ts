import { create } from 'zustand';
import { Recipe } from '@workspace/api-client-react/src/generated/api.schemas';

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
