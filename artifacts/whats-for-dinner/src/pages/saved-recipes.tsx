import { useState } from "react";
import { useLocation } from "wouter";
import { useGetSavedRecipes, useDeleteSavedRecipe, getGetSavedRecipesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, Trash2, ExternalLink, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function SavedRecipes() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: savedRecipes = [], isLoading } = useGetSavedRecipes();
  const deleteRecipe = useDeleteSavedRecipe();
  
  const [recipeToDelete, setRecipeToDelete] = useState<number | null>(null);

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
      <div className="mb-10">
        <h1 className="font-serif text-4xl font-bold text-foreground flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-primary" />
          Recipe Book
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">Your collection of delicious saved recipes.</p>
      </div>

      {savedRecipes.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-border border-dashed">
          <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h2 className="text-2xl font-serif font-semibold text-foreground mb-2">Your book is empty</h2>
          <p className="text-muted-foreground mb-6">Start exploring ingredients to find your next meal.</p>
          <Button onClick={() => setLocation("/")} size="lg">
            Find Recipes
          </Button>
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
                <p className="text-sm mb-4 line-clamp-3 text-muted-foreground">
                  {recipe.description}
                </p>
                
                <div className="flex items-center gap-4 text-sm font-medium text-foreground">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-primary" />
                    {recipe.cookTime}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-primary" />
                    {recipe.servings}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-0 pb-6 px-6 bg-muted/20">
                <Button className="w-full mt-4 bg-background hover:bg-muted text-foreground border border-border" variant="outline">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View Full Recipe
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!recipeToDelete} onOpenChange={(open) => !open && setRecipeToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Recipe</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this recipe from your recipe book? This action cannot be undone.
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
