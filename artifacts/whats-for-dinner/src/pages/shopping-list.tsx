import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useGetSavedRecipes } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ShoppingCart, Copy, RefreshCw, CheckCheck } from "lucide-react";
import { toast } from "sonner";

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

export default function ShoppingList() {
  const [_, setLocation] = useLocation();
  const { data: savedRecipes = [], isLoading } = useGetSavedRecipes();
  const [checked, setChecked] = useState<Set<string>>(loadChecked);

  useEffect(() => {
    saveChecked(checked);
  }, [checked]);

  const shoppingList = (() => {
    const map = new Map<string, string[]>();
    for (const recipe of savedRecipes) {
      const items =
        recipe.userIngredients && recipe.userIngredients.length > 0
          ? recipe.userIngredients
          : recipe.ingredients;
      for (const ing of items) {
        const key = ing.trim();
        if (!key) continue;
        const existing = map.get(key) ?? [];
        if (!existing.includes(recipe.name)) map.set(key, [...existing, recipe.name]);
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

  const copyList = () => {
    const text = unchecked.map(x => `• ${x.item}`).join("\n");
    navigator.clipboard.writeText(text).then(() => toast.success("Shopping list copied!"));
  };

  if (isLoading) {
    return (
      <div className="container max-w-2xl mx-auto px-4 py-12 flex justify-center mt-20">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="container max-w-2xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h1 className="font-serif text-4xl font-bold text-foreground flex items-center gap-3">
          <ShoppingCart className="w-8 h-8 text-primary" />
          Shopping List
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Everything you need to buy for your saved recipes.
        </p>
      </div>

      {shoppingList.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-border">
          <ShoppingCart className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-40" />
          <h2 className="text-2xl font-serif font-semibold text-foreground mb-2">Your list is empty</h2>
          <p className="text-muted-foreground mb-6">
            Save some recipes and the ingredients you need will appear here.
          </p>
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
                <Button variant="ghost" size="sm" onClick={() => setChecked(new Set())} className="gap-2 text-muted-foreground">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={copyList} disabled={unchecked.length === 0} className="gap-2">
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
                    <Checkbox checked={false} onCheckedChange={() => toggleItem(item)} className="mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-base text-foreground font-medium leading-snug">{item}</p>
                      {recipes.length > 0 && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">for {recipes.join(", ")}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center py-12 gap-2">
                <CheckCheck className="w-10 h-10 text-secondary" />
                <p className="font-semibold text-foreground">All done!</p>
                <p className="text-sm text-muted-foreground">You've got everything you need.</p>
              </div>
            )}
          </Card>

          {/* Checked items */}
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
  );
}
