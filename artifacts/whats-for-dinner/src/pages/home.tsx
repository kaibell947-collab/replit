import { useState, KeyboardEvent } from "react";
import { useLocation } from "wouter";
import { useGenerateRecipes, useGetPopularIngredients } from "@workspace/api-client-react";
import { useRecipeStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChefHat, Plus, X, Sparkles, AlertCircle, UtensilsCrossed, Search } from "lucide-react";
import { toast } from "sonner";

export default function Home() {
  const [_, setLocation] = useLocation();
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [dietary, setDietary] = useState<string>("");
  const [cuisine, setCuisine] = useState<string>("");
  const [hiddenQuickAdd, setHiddenQuickAdd] = useState<Set<string>>(new Set());

  const { data: popularIngredients = [], isLoading: isLoadingPopular } = useGetPopularIngredients();
  
  const generateRecipes = useGenerateRecipes();
  const setGeneratedRecipes = useRecipeStore(state => state.setGeneratedRecipes);

  const addIngredient = (ingredient: string) => {
    const trimmed = ingredient.trim().toLowerCase();
    if (trimmed && !ingredients.includes(trimmed)) {
      setIngredients(prev => [...prev, trimmed]);
    }
    setInputValue("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addIngredient(inputValue);
    }
  };

  const removeIngredient = (ingredientToRemove: string) => {
    setIngredients(prev => prev.filter(i => i !== ingredientToRemove));
  };

  const handleGenerate = () => {
    if (ingredients.length === 0) {
      toast.error("Please add some ingredients first");
      return;
    }

    generateRecipes.mutate(
      { 
        data: { 
          ingredients,
          ...(dietary && dietary !== "none" ? { dietary } : {}),
          ...(cuisine && cuisine !== "any" ? { cuisine } : {})
        } 
      },
      {
        onSuccess: (data) => {
          if (data.recipes.length === 0) {
            toast.info("Gemini couldn't find matching recipes — try different ingredients!");
            return;
          }
          setGeneratedRecipes(data.recipes);
          setLocation("/recipes");
        },
        onError: () => {
          toast.error("Failed to generate recipes. Please try again.");
        }
      }
    );
  };

  return (
    <div className="container max-w-3xl mx-auto px-4 py-12 md:py-24 relative">
      {/* Decorative background blurs */}
      <div className="absolute top-20 -left-20 w-72 h-72 bg-primary/10 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute top-40 -right-20 w-96 h-96 bg-accent/20 rounded-full blur-3xl -z-10 pointer-events-none" />

      <div className="text-center mb-12">
        <h1 className="font-serif text-5xl md:text-6xl font-bold tracking-tight text-foreground mb-4">
          What's for Tea?
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-xl mx-auto">
          Tell us what's in your fridge, and we'll find something delicious.
        </p>
      </div>

      <Card className="border-border/50 shadow-xl bg-card/80 backdrop-blur-sm overflow-hidden">
        <CardContent className="p-6 md:p-8 space-y-8">
          {/* Ingredients Input */}
          <div className="space-y-4">
            <Label htmlFor="ingredients" className="text-base font-medium flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-primary" />
              What ingredients do you have?
            </Label>
            <Input
              id="ingredients"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. Chicken, Rice, Bell Peppers (press Enter)"
              className="text-lg py-6 px-4 bg-background/50 border-muted focus-visible:ring-primary/30"
            />
            <Button 
              size="sm" 
              variant="ghost" 
              className="text-muted-foreground hover:text-primary flex items-center gap-1"
              onClick={() => addIngredient(inputValue)}
            >
              <Plus className="w-4 h-4" />
              Add ingredient
            </Button>

            {/* Selected Ingredients */}
            {ingredients.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {ingredients.map(ingredient => (
                  <Badge 
                    key={ingredient} 
                    variant="secondary" 
                    className="pl-3 pr-2 py-1.5 text-sm font-medium bg-primary/10 text-primary-foreground hover:bg-primary/20 border-0 flex items-center gap-1.5 animate-in fade-in zoom-in duration-200"
                    style={{ color: 'hsl(var(--primary))' }}
                  >
                    {ingredient}
                    <button 
                      onClick={() => removeIngredient(ingredient)}
                      className="text-primary/70 hover:text-primary rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            {/* Popular Ingredients */}
            {!isLoadingPopular && popularIngredients.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Quick Add</p>
                <div className="flex flex-wrap gap-2">
                  {popularIngredients
                    .filter(pi => !hiddenQuickAdd.has(pi.name.toLowerCase()))
                    .slice(0, 8)
                    .map(pi => {
                      const isSelected = ingredients.includes(pi.name.toLowerCase());
                      return (
                        <Badge
                          key={pi.name}
                          variant="outline"
                          className={`group/chip cursor-pointer transition-all pr-1 ${
                            isSelected
                              ? "opacity-50"
                              : "hover:bg-accent/20 hover:text-accent-foreground border-border/50 text-muted-foreground"
                          }`}
                          onClick={() => !isSelected && addIngredient(pi.name)}
                        >
                          <Plus className="w-3 h-3 mr-1 opacity-50" />
                          {pi.name}
                          <button
                            className="ml-1.5 opacity-0 group-hover/chip:opacity-60 hover:!opacity-100 transition-opacity rounded-full hover:bg-destructive/20 p-0.5"
                            onClick={(e) => {
                              e.stopPropagation();
                              setHiddenQuickAdd(prev => new Set([...prev, pi.name.toLowerCase()]));
                            }}
                            title="Remove from quick add"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </Badge>
                      );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border/50">
            <div className="space-y-3">
              <Label htmlFor="dietary">Dietary Preference</Label>
              <Select value={dietary} onValueChange={setDietary}>
                <SelectTrigger id="dietary" className="bg-background/50">
                  <SelectValue placeholder="No preference" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No preference</SelectItem>
                  <SelectItem value="vegetarian">Vegetarian</SelectItem>
                  <SelectItem value="vegan">Vegan</SelectItem>
                  <SelectItem value="gluten-free">Gluten-free</SelectItem>
                  <SelectItem value="keto">Keto</SelectItem>
                  <SelectItem value="paleo">Paleo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-3">
              <Label htmlFor="cuisine">Cuisine</Label>
              <Select value={cuisine} onValueChange={setCuisine}>
                <SelectTrigger id="cuisine" className="bg-background/50">
                  <SelectValue placeholder="Any cuisine" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any cuisine</SelectItem>
                  <SelectItem value="italian">Italian</SelectItem>
                  <SelectItem value="mexican">Mexican</SelectItem>
                  <SelectItem value="asian">Asian</SelectItem>
                  <SelectItem value="mediterranean">Mediterranean</SelectItem>
                  <SelectItem value="american">American</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Action */}
          <div className="pt-6">
            <Button 
              size="lg" 
              className="w-full text-lg h-14 rounded-xl shadow-md transition-all hover:shadow-lg relative overflow-hidden group"
              onClick={handleGenerate}
              disabled={generateRecipes.isPending}
              data-testid="button-generate"
            >
              {generateRecipes.isPending ? (
                <div className="flex flex-col items-center justify-center space-y-1">
                  <div className="flex items-center gap-2">
                    <Search className="w-5 h-5 animate-pulse text-accent" />
                    <span>Finding recipes...</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Search className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  Find Recipes
                </div>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Loading Overlay */}
      {generateRecipes.isPending && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center flex-col animate-in fade-in">
          <div className="w-24 h-24 mb-8 relative">
            <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin"></div>
            <Sparkles className="w-8 h-8 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
          </div>
          <h2 className="font-serif text-3xl font-bold text-foreground mb-2">Finding recipes...</h2>
          <p className="text-muted-foreground max-w-sm text-center">
            Searching for the best recipes that match your ingredients...
          </p>
        </div>
      )}
    </div>
  );
}
