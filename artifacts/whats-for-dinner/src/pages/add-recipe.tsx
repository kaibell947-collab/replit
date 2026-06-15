import { useState, KeyboardEvent } from "react";
import { useLocation } from "wouter";
import { useCreateRecipe, getListRecipesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, X, ArrowLeft, BookOpen, Utensils } from "lucide-react";
import { toast } from "sonner";

export default function AddRecipe() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createRecipe = useCreateRecipe();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [cookTime, setCookTime] = useState("");
  const [servings, setServings] = useState<number | "">("");
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [cuisine, setCuisine] = useState("");

  const [ingredients, setIngredients] = useState<string[]>([]);
  const [ingredientInput, setIngredientInput] = useState("");

  const [instructions, setInstructions] = useState<string[]>([]);
  const [instructionInput, setInstructionInput] = useState("");

  const [dietary, setDietary] = useState<string[]>([]);

  const toggleDietary = (tag: string) => {
    setDietary(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const addIngredient = () => {
    const trimmed = ingredientInput.trim();
    if (trimmed && !ingredients.includes(trimmed)) {
      setIngredients(prev => [...prev, trimmed]);
      setIngredientInput("");
    }
  };

  const addInstruction = () => {
    const trimmed = instructionInput.trim();
    if (trimmed) {
      setInstructions(prev => [...prev, trimmed]);
      setInstructionInput("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !description || ingredients.length === 0 || instructions.length === 0 || !cookTime || !servings) {
      toast.error("Please fill out all required fields, including at least one ingredient and instruction.");
      return;
    }

    createRecipe.mutate({
      data: {
        name,
        description,
        ingredients,
        instructions,
        cookTime,
        servings: Number(servings),
        difficulty,
        cuisine: cuisine || null,
        dietary: dietary.length > 0 ? dietary : null,
      }
    }, {
      onSuccess: () => {
        toast.success("Recipe added to catalog!");
        queryClient.invalidateQueries({ queryKey: getListRecipesQueryKey() });
        setLocation("/recipes-catalog");
      },
      onError: () => {
        toast.error("Failed to add recipe. Please try again.");
      }
    });
  };

  return (
    <div className="container max-w-4xl mx-auto px-4 py-12">
      <Button variant="ghost" className="mb-6 -ml-4 text-muted-foreground hover:text-foreground" onClick={() => window.history.back()}>
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      <div className="mb-8">
        <h1 className="font-serif text-4xl font-bold text-foreground flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-primary" />
          Add a Recipe
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">Log a new recipe into the shared catalog.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <Card className="border-border/50 shadow-md">
          <CardHeader className="bg-muted/30 pb-4">
            <CardTitle className="font-serif text-2xl">The Basics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-3">
              <Label htmlFor="name">Recipe Name *</Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Nonna's Lasagna" />
            </div>

            <div className="space-y-3">
              <Label htmlFor="description">Description *</Label>
              <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} placeholder="A short blurb about why this recipe is great..." className="min-h-[100px]" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-3">
                <Label htmlFor="cookTime">Cook Time *</Label>
                <Input id="cookTime" value={cookTime} onChange={e => setCookTime(e.target.value)} placeholder="e.g. 45 mins" />
              </div>
              <div className="space-y-3">
                <Label htmlFor="servings">Servings *</Label>
                <Input id="servings" type="number" min="1" value={servings} onChange={e => setServings(e.target.value ? Number(e.target.value) : "")} placeholder="e.g. 4" />
              </div>
              <div className="space-y-3">
                <Label htmlFor="difficulty">Difficulty *</Label>
                <Select value={difficulty} onValueChange={(val: any) => setDifficulty(val)}>
                  <SelectTrigger id="difficulty">
                    <SelectValue placeholder="Select difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Easy">Easy</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label htmlFor="cuisine">Cuisine (optional)</Label>
                <Input id="cuisine" value={cuisine} onChange={e => setCuisine(e.target.value)} placeholder="e.g. Italian" />
              </div>
              <div className="space-y-3">
                <Label>Dietary Tags (optional)</Label>
                <div className="flex flex-wrap gap-4 pt-2">
                  {["vegetarian", "vegan", "gluten-free"].map(tag => (
                    <div key={tag} className="flex items-center space-x-2">
                      <Checkbox 
                        id={`dietary-${tag}`} 
                        checked={dietary.includes(tag)}
                        onCheckedChange={() => toggleDietary(tag)}
                      />
                      <label
                        htmlFor={`dietary-${tag}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize"
                      >
                        {tag}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Ingredients */}
          <Card className="border-border/50 shadow-md">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="font-serif text-2xl">Ingredients</CardTitle>
              <CardDescription>Add ingredients one by one with quantities.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex gap-2">
                <Input 
                  placeholder="e.g. 2 cups flour" 
                  value={ingredientInput}
                  onChange={e => setIngredientInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addIngredient();
                    }
                  }}
                />
                <Button type="button" onClick={addIngredient} variant="secondary">Add</Button>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                {ingredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-md bg-secondary/10 border border-secondary/20">
                    <span className="text-sm">{ing}</span>
                    <button 
                      type="button"
                      onClick={() => setIngredients(prev => prev.filter((_, idx) => idx !== i))}
                      className="text-muted-foreground hover:text-destructive p-1 rounded-full hover:bg-destructive/10 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {ingredients.length === 0 && (
                  <p className="text-sm text-muted-foreground italic text-center py-4 border border-dashed rounded-md border-border">No ingredients added yet.</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Instructions */}
          <Card className="border-border/50 shadow-md">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="font-serif text-2xl">Instructions</CardTitle>
              <CardDescription>Step-by-step instructions.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex gap-2">
                <Input 
                  placeholder="e.g. Preheat oven to 350°F" 
                  value={instructionInput}
                  onChange={e => setInstructionInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addInstruction();
                    }
                  }}
                />
                <Button type="button" onClick={addInstruction} variant="secondary">Add</Button>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                {instructions.map((inst, i) => (
                  <div key={i} className="flex gap-3 p-3 rounded-md bg-secondary/10 border border-secondary/20 items-start">
                    <span className="font-bold text-primary text-sm mt-0.5">{i + 1}.</span>
                    <span className="text-sm flex-1">{inst}</span>
                    <button 
                      type="button"
                      onClick={() => setInstructions(prev => prev.filter((_, idx) => idx !== i))}
                      className="text-muted-foreground hover:text-destructive p-1 rounded-full hover:bg-destructive/10 transition-colors mt-0.5"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {instructions.length === 0 && (
                  <p className="text-sm text-muted-foreground italic text-center py-4 border border-dashed rounded-md border-border">No instructions added yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <Button type="button" variant="ghost" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={createRecipe.isPending} className="min-w-[150px]">
            {createRecipe.isPending ? "Adding..." : "Add Recipe"}
          </Button>
        </div>
      </form>
    </div>
  );
}
