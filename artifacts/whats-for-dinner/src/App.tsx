import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { Layout } from "@/components/layout";
import Home from "@/pages/home";
import Recipes from "@/pages/recipes";
import RecipeDetail from "@/pages/recipe-detail";
import SavedRecipes from "@/pages/saved-recipes";
import ShoppingList from "@/pages/shopping-list";
import AddRecipe from "@/pages/add-recipe";
import RecipesCatalog from "@/pages/recipes-catalog";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/recipes" component={Recipes} />
        <Route path="/recipe/:name" component={RecipeDetail} />
        <Route path="/saved" component={SavedRecipes} />
        <Route path="/shopping-list" component={ShoppingList} />
        <Route path="/add-recipe" component={AddRecipe} />
        <Route path="/recipes-catalog" component={RecipesCatalog} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
