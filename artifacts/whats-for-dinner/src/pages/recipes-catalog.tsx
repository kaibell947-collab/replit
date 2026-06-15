import { useLocation } from "wouter";
import { useListRecipes, useDeleteRecipe, getListRecipesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, ChefHat, Plus, Trash2, Globe } from "lucide-react";
import { toast } from "sonner";
import { useRecipeStore } from "@/lib/store";

export default function RecipesCatalog() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { setSelectedRecipe } = useRecipeStore();
  
  const { data: recipes, isLoading } = useListRecipes();
  const deleteRecipe = useDeleteRecipe();

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this recipe from the catalog?")) {
      deleteRecipe.mutate({ id }, {
        onSuccess: () => {
          toast.success("Recipe deleted");
          queryClient.invalidateQueries({ queryKey: getListRecipesQueryKey() });
        },
        onError: () => {
          toast.error("Failed to delete recipe");
        }
      });
    }
  };

  const getDifficultyColor = (diff: string) => {
    switch(diff) {
      case 'Easy': return 'bg-secondary/20 text-secondary-foreground border-secondary/30';
      case 'Medium': return 'bg-accent/20 text-accent-foreground border-accent/30';
      case 'Hard': return 'bg-destructive/10 text-destructive border-destructive/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const viewRecipe = (recipe: any) => {
    setSelectedRecipe(recipe);
    setLocation(`/recipe/${encodeURIComponent(recipe.name)}`);
  };

  return (
    <div className="container max-w-6xl mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-4xl font-bold text-foreground flex items-center gap-3">
            <Globe className="w-8 h-8 text-primary" />
            Recipe Catalog
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">Browse all recipes available in the shared database.</p>
        </div>
        <Button onClick={() => setLocation("/add-recipe")} size="lg" className="shrink-0 gap-2">
          <Plus className="w-5 h-5" />
          Add Recipe
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : !recipes || recipes.length === 0 ? (
        <div className="text-center py-20 bg-muted/20 rounded-2xl border border-dashed border-border/60">
          <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-serif font-bold text-foreground mb-2">The catalog is empty</h2>
          <p className="text-muted-foreground mb-6">Be the first to add a delicious recipe to our database!</p>
          <Button onClick={() => setLocation("/add-recipe")}>Add Your First Recipe</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map((recipe) => (
            <Card 
              key={recipe.id} 
              className="flex flex-col overflow-hidden border-border/50 hover:border-primary/30 transition-all hover:shadow-lg group bg-card cursor-pointer"
              onClick={() => viewRecipe(recipe)}
            >
              <CardHeader className="pb-4 bg-muted/30">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex gap-2">
                    <Badge variant="outline" className={getDifficultyColor(recipe.difficulty)}>
                      {recipe.difficulty}
                    </Badge>
                    {recipe.cuisine && (
                      <Badge variant="secondary" className="bg-primary/10 text-primary-foreground border-none">
                        {recipe.cuisine}
                      </Badge>
                    )}
                  </div>
                  
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 w-8 -mr-2 -mt-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => handleDelete(recipe.id, e)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                <CardTitle className="font-serif text-xl line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                  {recipe.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 pt-4">
                <CardDescription className="text-sm mb-4 line-clamp-3 text-foreground/80">
                  {recipe.description}
                </CardDescription>
                
                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {recipe.cookTime}
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {recipe.servings} servings
                  </div>
                </div>

                {recipe.dietary && recipe.dietary.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-auto pt-2 border-t border-border/30">
                    {recipe.dietary.map(d => (
                      <span key={d} className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                        {d}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}