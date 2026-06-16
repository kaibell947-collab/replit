import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useGetSavedRecipes, useDeleteSavedRecipe, getGetSavedRecipesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Clock, Users, Trash2, BookOpen, ShoppingCart, Copy, CheckCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const STORAGE_KEY = "whats-for-tea:shopping-checked";

function loadChecked(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveChecked(checked: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(checked)));
}

export default function SavedRecipes() {
  const [_, setLocation] = useLocation();
  const [tab, setTab] = useState<"recipes" | "shopping">("recipes");
  const queryClient = useQueryClient();
  const { data: savedRecipes = [], isLoading } = useGetSavedRecipes();
  const deleteRecipe = useDeleteSavedRecipe();
  const [recipeToDelete, setRecipeToDelete] = useState<number | null>(null);
  const [checked, setChecked] = useState<Set<string>>(loadChecked);

  useEffect(() => {
    saveChecked(checked);
  }, [checked]);

  // Aggregate all unique ingredients across all saved recipes
  const shoppingList = (() => {
    const map = new Map<string, string[]>(); // ingredient → recipe names
    for (const recipe of savedRecipes) {
      const items = (recipe.userIngredients && recipe.userIngredients.length > 0)
        ? recipe.userIngredients   // missing ingredients the user needs to buy
        : recipe.ingredients;      // fall back to all ingredients
      for (const ing of items) {
        const key = ing.trim();
        if (!key) continue;
        const existing = map.get(key) ?? [];
        if (!existing.includes(recipe.name)) {
          map.set(key, [...existing, recipe.name]);
        }
      }
    }
    return Array.from(map.entries())
      .map(([item, recipes]) => ({ item, recipes }))
      .sort((a, b) => a.item.localeCompare(b.item));
  })();

  const unchecked = shoppingList.filter(x => !checked.has(x.item));
  const checkedItems = shoppingList.filter(x => checked.has(x.item));

  const toggleItem = (item: string) => {
    setChecked(prev => {
      const next = new Set(prev);
      next.has(item) ? next.delete(item) : next.add(item);
      return next;
    });
  };

  const clearChecked = () => setChecked(new Set());

  const copyList = () => {
    const text = unchecked.map(x => `• ${x.item}`).join("\n");
    navigator.clipboard.writeText(text).then(() => toast.success("Shopping list copied!"));
  };

  const handleDelete = () => {
    if (!recipeToDelete) return;
    deleteRecipe.mutate(
      { id: recipeToDelete },
      {
        onSuccess: () => {
          toast.success("Recipe removed from your book");
          queryClient.invalidateQueries({ queryKey: getGetSavedRecipesQueryKey() });
          setRecipeToDelete(null);
        },
        onError: () => {
          toast.error("Failed to delete recipe");
          setRecipeToDelete(null);
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="container max-w-5xl mx-auto px-4 py-12 flex justify-center mt-20">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container max-w-5xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h1 className="font-serif text-4xl font-bold text-foreground flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-primary" />
          Recipe Book
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">Your saved recipes and shopping list.</p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-2 mb-8 bg-muted/40 p-1 rounded-xl w-fit">
        <button
          onClick={() => setTab("recipes")}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === "recipes" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          My Recipes
          {savedRecipes.length > 0 && (
            <span className="ml-1 bg-primary/10 text-primary text-xs rounded-full px-2 py-0.5 font-semibold">
              {savedRecipes.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab("shopping")}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === "shopping" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          Shopping List
          {unchecked.length > 0 && (
            <span className="ml-1 bg-secondary/20 text-secondary-foreground text-xs rounded-full px-2 py-0.5 font-semibold">
              {unchecked.length}
            </span>
          )}
        </button>
      </div>

      {/* My Recipes tab */}
      {tab === "recipes" && (
        savedRecipes.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-2xl border border-border border-dashed">
            <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h2 className="text-2xl font-serif font-semibold text-foreground mb-2">Your book is empty</h2>
            <p className="text-muted-foreground mb-6">Find a recipe you love and save it here.</p>
            <Button onClick={() => setLocation("/")} size="lg">Find Recipes</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedRecipes.map((recipe) => (
              <Card key={recipe.id} className="flex flex-col overflow-hidden border-border hover:border-primary/30 transition-all hover:shadow-lg group bg-card">
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant="secondary" className="bg-secondary/10 text-secondary-foreground">
                      {recipe.difficulty}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setRecipeToDelete(recipe.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <CardTitle className="font-serif text-xl line-clamp-2 leading-tight">
                    {recipe.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 pt-0">
                  <p className="text-sm mb-4 line-clamp-3 text-muted-foreground">{recipe.description}</p>
                  <div className="flex items-center gap-4 text-sm font-medium text-foreground">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-primary" />
                      {recipe.cookTime}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-primary" />
                      {recipe.servings} servings
                    </div>
                  </div>
                  {recipe.userIngredients && recipe.userIngredients.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                      <ShoppingCart className="w-3.5 h-3.5" />
                      {recipe.userIngredients.length} item{recipe.userIngredients.length !== 1 ? "s" : ""} to buy
                    </div>
                  )}
                </CardContent>
                <CardFooter className="pt-0 pb-6 px-6 bg-muted/20">
                  <Button
                    className="w-full mt-4 gap-2"
                    variant="outline"
                    onClick={() => setTab("shopping")}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    View Shopping List
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )
      )}

      {/* Shopping List tab */}
      {tab === "shopping" && (
        <div className="max-w-2xl">
          {shoppingList.length === 0 ? (
            <div className="text-center py-20 bg-card rounded-2xl border border-border border-dashed">
              <ShoppingCart className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h2 className="text-2xl font-serif font-semibold text-foreground mb-2">No items yet</h2>
              <p className="text-muted-foreground mb-6">Save some recipes and the ingredients you need to buy will appear here.</p>
              <Button onClick={() => setLocation("/")} size="lg">Find Recipes</Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {unchecked.length} of {shoppingList.length} item{shoppingList.length !== 1 ? "s" : ""} remaining
                </p>
                <div className="flex gap-2">
                  {checkedItems.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearChecked} className="gap-2 text-muted-foreground">
                      <RefreshCw className="w-3.5 h-3.5" />
                      Reset
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={copyList} className="gap-2" disabled={unchecked.length === 0}>
                    <Copy className="w-3.5 h-3.5" />
                    Copy list
                  </Button>
                </div>
              </div>

              {/* Progress bar */}
              {checkedItems.length > 0 && (
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-secondary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(checkedItems.length / shoppingList.length) * 100}%` }}
                  />
                </div>
              )}

              {/* Unchecked items */}
              <Card className="p-0 overflow-hidden">
                {unchecked.length > 0 ? (
                  <ul className="divide-y divide-border/50">
                    {unchecked.map(({ item, recipes }) => (
                      <li
                        key={item}
                        className="flex items-start gap-4 px-5 py-4 hover:bg-muted/30 transition-colors cursor-pointer"
                        onClick={() => toggleItem(item)}
                      >
                        <Checkbox
                          checked={false}
                          onCheckedChange={() => toggleItem(item)}
                          className="mt-0.5 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-base text-foreground font-medium leading-snug">{item}</p>
                          {recipes.length > 0 && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              for {recipes.join(", ")}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col items-center py-10 gap-2">
                    <CheckCheck className="w-10 h-10 text-secondary" />
                    <p className="font-semibold text-foreground">All done!</p>
                    <p className="text-sm text-muted-foreground">You've got everything you need.</p>
                  </div>
                )}
              </Card>

              {/* Checked-off items */}
              {checkedItems.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                    Already have ({checkedItems.length})
                  </p>
                  <ul className="space-y-1">
                    {checkedItems.map(({ item }) => (
                      <li
                        key={item}
                        className="flex items-center gap-4 px-5 py-3 rounded-lg hover:bg-muted/20 cursor-pointer transition-colors"
                        onClick={() => toggleItem(item)}
                      >
                        <Checkbox checked={true} onCheckedChange={() => toggleItem(item)} className="flex-shrink-0" />
                        <span className="text-sm text-muted-foreground line-through">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <Dialog open={!!recipeToDelete} onOpenChange={(open) => !open && setRecipeToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Recipe</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this recipe from your book? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecipeToDelete(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteRecipe.isPending}>
              {deleteRecipe.isPending ? "Deleting..." : "Delete Recipe"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
