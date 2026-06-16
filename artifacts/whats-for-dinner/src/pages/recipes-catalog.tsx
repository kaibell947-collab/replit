import { useState, useMemo, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { useRecipeStore, type Recipe } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Globe, ChefHat, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface BrowseMeal {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
  strArea: string;
}

const ALL_AREAS = [
  "British", "Irish", "Chinese", "Greek", "Italian", "Jamaican",
  "Japanese", "Spanish", "Moroccan", "Turkish", "Tunisian", "Portuguese",
  "Egyptian", "Mexican", "Thai", "Vietnamese",
];

export default function RecipesCatalog() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { setSelectedRecipe } = useRecipeStore();
  const [activeArea, setActiveArea] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search]);

  // Full browse list (used when no search term)
  const { data: browseData, isLoading: browseLoading } = useQuery<{ meals: BrowseMeal[] }>({
    queryKey: ["browse-meals"],
    queryFn: () => fetch("/api/recipes/browse").then(r => r.json()),
    staleTime: 30 * 60 * 1000,
  });

  // Search results (used when there's a search term)
  const { data: searchData, isFetching: searchFetching } = useQuery<{ meals: BrowseMeal[] }>({
    queryKey: ["browse-search", debouncedSearch],
    queryFn: () =>
      fetch(`/api/recipes/browse/search?q=${encodeURIComponent(debouncedSearch)}`).then(r => r.json()),
    enabled: debouncedSearch.length > 0,
    staleTime: 2 * 60 * 1000,
  });

  const isSearching = debouncedSearch.length > 0;
  const isLoading = isSearching ? searchFetching && !searchData : browseLoading;
  const allMeals = isSearching ? (searchData?.meals ?? []) : (browseData?.meals ?? []);

  const filtered = useMemo(() => {
    if (activeArea === "All") return allMeals;
    return allMeals.filter(m => m.strArea === activeArea);
  }, [allMeals, activeArea]);

  const handleMealClick = async (meal: BrowseMeal) => {
    setLoadingId(meal.idMeal);
    try {
      const res = await fetch(`/api/recipes/browse/${meal.idMeal}`);
      if (!res.ok) throw new Error("Failed to load");
      const recipe: Recipe = await res.json();
      setSelectedRecipe(recipe);
      setLocation(`/recipe/${encodeURIComponent(recipe.name)}`);
    } catch {
      toast.error("Couldn't load recipe details");
    } finally {
      setLoadingId(null);
    }
  };

  const totalMeals = browseData?.meals.length ?? 0;

  return (
    <div className="container max-w-7xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-serif text-4xl font-bold text-foreground flex items-center gap-3 mb-2">
          <Globe className="w-8 h-8 text-primary" />
          Browse All Recipes
        </h1>
        <p className="text-muted-foreground text-lg">
          {totalMeals > 0 ? `${totalMeals} recipes from ${ALL_AREAS.length} cuisines` : "Loading…"}
        </p>
      </div>

      <div className="flex flex-col gap-4 mb-8">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or ingredient…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
          {searchFetching && debouncedSearch && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {["All", ...ALL_AREAS].map(area => (
            <Button
              key={area}
              size="sm"
              variant={activeArea === area ? "default" : "outline"}
              onClick={() => setActiveArea(area)}
              className="rounded-full"
            >
              {area}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-24">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24 bg-muted/20 rounded-2xl border border-dashed border-border/60">
          <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-serif font-bold mb-2">No recipes found</h2>
          <p className="text-muted-foreground">
            {isSearching
              ? `No results for "${debouncedSearch}" — try a different word or ingredient.`
              : "Try a different filter."}
          </p>
        </div>
      ) : (
        <>
          {isSearching && (
            <p className="text-sm text-muted-foreground mb-4">
              {filtered.length} result{filtered.length !== 1 ? "s" : ""} for "{debouncedSearch}"
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filtered.map(meal => (
              <button
                key={meal.idMeal}
                onClick={() => handleMealClick(meal)}
                disabled={loadingId === meal.idMeal}
                className="group relative flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card hover:border-primary/40 hover:shadow-lg transition-all text-left disabled:opacity-60"
              >
                <div className="relative aspect-square overflow-hidden bg-muted">
                  <img
                    src={meal.strMealThumb}
                    alt={meal.strMeal}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {loadingId === meal.idMeal && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
                    </div>
                  )}
                  <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] font-medium px-1.5 py-0.5 rounded-full">
                    {meal.strArea}
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="text-sm font-medium leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                    {meal.strMeal}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
