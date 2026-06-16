import { Link, useLocation } from "wouter";
import { UtensilsCrossed, BookOpen, ShoppingCart } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground font-sans flex flex-col">
      <header className="border-b border-border/40 bg-card/50 backdrop-blur-md sticky top-0 z-50">
        <div className="container max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-primary/10 p-2 rounded-xl group-hover:bg-primary/20 transition-colors">
              <UtensilsCrossed className="w-5 h-5 text-primary" />
            </div>
            <span className="font-serif font-bold text-xl tracking-tight text-foreground">
              What's in the Fridge?
            </span>
          </Link>

          <nav className="flex items-center gap-4">
            <Link 
              href="/recipes-catalog" 
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                location === '/recipes-catalog' 
                  ? 'bg-secondary text-secondary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4" />
              Browse All
            </Link>
            <Link 
              href="/add-recipe" 
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                location === '/add-recipe' 
                  ? 'bg-secondary text-secondary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4" />
              Add Recipe
            </Link>
            <Link 
              href="/saved" 
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                location === '/saved' 
                  ? 'bg-secondary text-secondary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Recipe Book
            </Link>
            <Link 
              href="/shopping-list" 
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                location === '/shopping-list' 
                  ? 'bg-secondary text-secondary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              Shopping List
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="py-8 border-t border-border mt-auto">
        <div className="container max-w-5xl mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Your friendly kitchen companion.</p>
        </div>
      </footer>
    </div>
  );
}
