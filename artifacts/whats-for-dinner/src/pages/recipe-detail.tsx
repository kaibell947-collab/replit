import { useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useRecipeStore } from "@/lib/store";
import { useSaveRecipe, getGetSavedRecipesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Clock, Users, ArrowLeft, BookmarkPlus, ChefHat, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function RecipeDetail() {
  const [_, setLocation] = useLocation();
  const { name } = useParams();
  const { selectedRecipe } = useRecipeStore();
  const queryClient = useQueryClient();
  const saveRecipe = useSaveRecipe();

  useEffect(() => {
    if (!selectedRecipe) {
      setLocation("/recipes");
    }
  }, [selectedRecipe, setLocation]);

  if (!selectedRecipe) return null;

  const handleSave = () => {
    saveRecipe.mutate(
      {
        data: {
          name: selectedRecipe.name,
          description: selectedRecipe.description,
          ingredients: selectedRecipe.ingredients,
          instructions: selectedRecipe.instructions,
          cookTime: selectedRecipe.cookTime,
          servings: selectedRecipe.servings,
          difficulty: selectedRecipe.difficulty,
          userIngredients: selectedRecipe.missingIngredients ?? [],
        }
      },
      {
        onSuccess: () => {
          toast.success("Recipe saved to your book!");
          queryClient.invalidateQueries({ queryKey: getGetSavedRecipesQueryKey() });
        },
        onError: () => {
          toast.error("Failed to save recipe");
        }
      }
    );
  };

  return (
    <div className="container max-w-4xl mx-auto px-4 py-12">
      <Button variant="ghost" className="mb-6 -ml-4 text-muted-foreground hover:text-foreground" onClick={() => window.history.back()}>
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-10">
          <div>
            <h1 className="font-serif text-4xl md:text-5xl font-bold text-foreground leading-tight mb-4">
              {selectedRecipe.name}
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed">
              {selectedRecipe.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 py-4 border-y border-border/50">
            <div className="flex items-center gap-2 text-foreground">
              <Clock className="w-5 h-5 text-primary" />
              <span className="font-medium">{selectedRecipe.cookTime}</span>
            </div>
            <div className="w-px h-6 bg-border"></div>
            <div className="flex items-center gap-2 text-foreground">
              <Users className="w-5 h-5 text-primary" />
              <span className="font-medium">{selectedRecipe.servings} servings</span>
            </div>
            <div className="w-px h-6 bg-border"></div>
            <Badge variant="secondary" className="text-sm py-1 font-medium bg-secondary/10 text-secondary-foreground">
              {selectedRecipe.difficulty}
            </Badge>
          </div>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-6 flex items-center gap-2">
              <ChefHat className="w-6 h-6 text-accent" />
              Instructions
            </h2>
            <div className="space-y-6">
              {selectedRecipe.instructions.map((step: string, idx: number) => (
                <div key={idx} className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm mt-0.5">
                    {idx + 1}
                  </div>
                  <p className="text-lg text-foreground/90 leading-relaxed pt-1">
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <Card className="p-6 sticky top-24 bg-card shadow-lg border-border/50">
            <div className="mb-6">
              <Button 
                onClick={handleSave} 
                disabled={saveRecipe.isPending}
                className="w-full h-12 text-base font-medium"
              >
                <BookmarkPlus className="w-5 h-5 mr-2" />
                Save Recipe
              </Button>
            </div>

            <h3 className="font-serif text-xl font-bold mb-4">Ingredients</h3>
            <ul className="space-y-3">
              {selectedRecipe.ingredients.map((ing: string, idx: number) => {
                const isMissing = selectedRecipe.missingIngredients?.includes(ing);
                return (
                  <li key={idx} className={`flex items-start gap-3 pb-3 border-b border-border/40 last:border-0 last:pb-0 ${isMissing ? 'opacity-60' : ''}`}>
                    <CheckCircle2 className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isMissing ? 'text-muted-foreground' : 'text-secondary'}`} />
                    <span className="text-base text-foreground/90">{ing}</span>
                  </li>
                );
              })}
            </ul>

            {selectedRecipe.missingIngredients && selectedRecipe.missingIngredients.length > 0 && (
              <div className="mt-6 pt-6 border-t border-border/50">
                <p className="text-sm font-semibold text-destructive/80 uppercase tracking-wider mb-2">
                  Missing Ingredients
                </p>
                <ul className="space-y-1">
                  {selectedRecipe.missingIngredients.map((ing: string, idx: number) => (
                    <li key={idx} className="text-sm text-muted-foreground flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-destructive/40" />
                      {ing}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
