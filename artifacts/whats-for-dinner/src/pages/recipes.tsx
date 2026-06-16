import { useEffect } from "react";
import { useLocation } from "wouter";
import { useRecipeStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, ArrowLeft, ArrowRight, ExternalLink, Globe } from "lucide-react";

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

  const getSiteName = (url: string | null | undefined) => {
    if (!url) return null;
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return null;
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
            {recipe.thumbnail && (
              <div className="relative w-full h-48 overflow-hidden">
                <img
                  src={recipe.thumbnail}
                  alt={recipe.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <Badge variant="outline" className={`${getDifficultyColor(recipe.difficulty)} bg-background/90 backdrop-blur-sm`}>
                    {recipe.difficulty}
                  </Badge>
                  <div className="flex items-center gap-1.5 bg-background/90 backdrop-blur-sm px-2.5 py-1 rounded-full border border-border/50 shadow-sm">
                    <div className="relative w-5 h-5 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="16" fill="none" className="stroke-muted" strokeWidth="4" />
                        <circle cx="18" cy="18" r="16" fill="none" className="stroke-primary" strokeWidth="4"
                          strokeDasharray="100" strokeDashoffset={100 - (recipe.matchScore ?? 0)} strokeLinecap="round" />
                      </svg>
                      <span className="absolute text-[7px] font-bold">{recipe.matchScore}%</span>
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground">Match</span>
                  </div>
                </div>
              </div>
            )}

            <CardHeader className={`pb-4 ${recipe.thumbnail ? "" : "bg-muted/30"}`}>
              {!recipe.thumbnail && (
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="outline" className={getDifficultyColor(recipe.difficulty)}>
                    {recipe.difficulty}
                  </Badge>
                  <div className="flex items-center gap-2 bg-background px-3 py-1 rounded-full border border-border shadow-sm">
                    <div className="relative w-6 h-6 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="16" fill="none" className="stroke-muted" strokeWidth="3" />
                        <circle cx="18" cy="18" r="16" fill="none" className="stroke-primary" strokeWidth="3"
                          strokeDasharray="100" strokeDashoffset={100 - (recipe.matchScore ?? 0)} strokeLinecap="round" />
                      </svg>
                      <span className="absolute text-[8px] font-bold">{recipe.matchScore}%</span>
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Match</span>
                  </div>
                </div>
              )}
              <CardTitle className="font-serif text-xl line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                {recipe.name}
              </CardTitle>
              {recipe.cuisine && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Globe className="w-3 h-3" />
                  {recipe.cuisine} cuisine
                </p>
              )}
            </CardHeader>

            <CardContent className="flex-1 pt-0 pb-4">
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
                <div className="p-3 bg-destructive/5 rounded-lg border border-destructive/10">
                  <p className="text-xs font-semibold text-destructive/80 uppercase tracking-wider mb-1">Need to buy</p>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {recipe.missingIngredients.join(', ')}
                  </p>
                </div>
              )}
            </CardContent>

            <CardFooter className="pt-0 pb-6 px-6 flex gap-2">
              <Button className="flex-1 group" variant="default" onClick={() => viewRecipe(recipe)}>
                View Recipe
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              {recipe.sourceUrl && (
                <Button variant="outline" size="icon" asChild title={`View on ${getSiteName(recipe.sourceUrl)}`}>
                  <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
