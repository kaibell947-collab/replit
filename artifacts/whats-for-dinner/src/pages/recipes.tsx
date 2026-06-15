import { useEffect } from "react";
import { useLocation } from "wouter";
import { useRecipeStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, Users, ArrowLeft, ChefHat, ArrowRight } from "lucide-react";

export default function Recipes() {
  const [_, setLocation] = useLocation();
  const { generatedRecipes, setSelectedRecipe } = useRecipeStore();

  useEffect(() => {
    if (generatedRecipes.length === 0) {
      setLocation("/");
    }
  }, [generatedRecipes, setLocation]);

  const viewRecipe = (recipe: any) => {
    setSelectedRecipe(recipe);
    setLocation(`/recipe/${encodeURIComponent(recipe.name)}`);
  };

  const getDifficultyColor = (diff: string) => {
    switch(diff) {
      case 'Easy': return 'bg-secondary/20 text-secondary-foreground border-secondary/30';
      case 'Medium': return 'bg-accent/20 text-accent-foreground border-accent/30';
      case 'Hard': return 'bg-destructive/10 text-destructive border-destructive/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="container max-w-5xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Button variant="ghost" className="mb-4 -ml-4 text-muted-foreground hover:text-foreground" onClick={() => setLocation("/")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to ingredients
          </Button>
          <h1 className="font-serif text-4xl font-bold text-foreground">Recipe Ideas</h1>
          <p className="text-muted-foreground mt-2 text-lg">Based on what's in your fridge.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {generatedRecipes.map((recipe, idx) => (
          <Card key={idx} className="flex flex-col overflow-hidden border-border/50 hover:border-primary/30 transition-all hover:shadow-lg group bg-card">
            <CardHeader className="pb-4 bg-muted/30">
              <div className="flex justify-between items-start mb-2">
                <Badge variant="outline" className={getDifficultyColor(recipe.difficulty)}>
                  {recipe.difficulty}
                </Badge>
                
                <div className="flex items-center gap-2 bg-background px-3 py-1 rounded-full border border-border shadow-sm">
                  <div className="relative w-6 h-6 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="18" cy="18" r="16" fill="none" className="stroke-muted" strokeWidth="3" />
                      <circle 
                        cx="18" cy="18" r="16" fill="none" className="stroke-primary" strokeWidth="3" 
                        strokeDasharray="100" strokeDashoffset={100 - (recipe.matchScore ?? 0)} strokeLinecap="round" 
                      />
                    </svg>
                    <span className="absolute text-[8px] font-bold">{recipe.matchScore}%</span>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Match</span>
                </div>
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

              {recipe.missingIngredients && recipe.missingIngredients.length > 0 && (
                <div className="mt-4 p-3 bg-destructive/5 rounded-lg border border-destructive/10">
                  <p className="text-xs font-semibold text-destructive/80 uppercase tracking-wider mb-1">Missing items</p>
                  <p className="text-sm text-muted-foreground truncate">
                    {recipe.missingIngredients.join(', ')}
                  </p>
                </div>
              )}
            </CardContent>
            <CardFooter className="pt-0 pb-6 px-6">
              <Button className="w-full group" variant="default" onClick={() => viewRecipe(recipe)}>
                View Recipe
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
