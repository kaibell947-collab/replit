import { db, recipesTable } from "@workspace/db";
import { count } from "drizzle-orm";

const starterRecipes = [
  {
    name: "Garlic Butter Pasta",
    description: "A simple, satisfying pasta dish with golden garlic and herb butter. Ready in under 20 minutes with pantry staples.",
    ingredients: ["300g spaghetti", "4 cloves garlic", "4 tbsp butter", "2 tbsp olive oil", "salt", "black pepper", "fresh parsley"],
    instructions: [
      "Cook spaghetti in salted boiling water until al dente. Reserve 1 cup pasta water before draining.",
      "While pasta cooks, thinly slice the garlic.",
      "Melt butter with olive oil in a large pan over medium heat. Add garlic and cook 2 minutes until golden.",
      "Add drained pasta to the pan with a splash of pasta water. Toss to coat.",
      "Season with salt and pepper, top with fresh parsley and serve immediately.",
    ],
    cookTime: "20 minutes",
    servings: 4,
    difficulty: "Easy",
    cuisine: "Italian",
    dietary: ["vegetarian"],
  },
  {
    name: "Classic Chicken Stir-Fry",
    description: "Tender chicken and crisp vegetables tossed in a savoury soy-ginger sauce. A weeknight staple done in one pan.",
    ingredients: ["500g chicken breast", "2 tbsp soy sauce", "1 tbsp sesame oil", "1 tbsp ginger", "3 cloves garlic", "1 bell pepper", "1 cup broccoli", "2 tbsp vegetable oil", "rice for serving"],
    instructions: [
      "Slice chicken breast into thin strips. Mix with 1 tbsp soy sauce and set aside for 10 minutes.",
      "Heat vegetable oil in a wok or large frying pan over high heat.",
      "Add chicken and stir-fry for 4–5 minutes until golden. Remove and set aside.",
      "Add garlic and ginger to the pan, cook 30 seconds. Add vegetables and stir-fry 3 minutes.",
      "Return chicken to the pan. Add remaining soy sauce and sesame oil. Toss everything together.",
      "Serve over steamed rice.",
    ],
    cookTime: "25 minutes",
    servings: 3,
    difficulty: "Easy",
    cuisine: "Asian",
    dietary: [],
  },
  {
    name: "Tomato Egg Drop Soup",
    description: "A light, comforting soup with silky egg ribbons in a bright tomato broth. Ready in 15 minutes.",
    ingredients: ["3 tomatoes", "3 eggs", "4 cups chicken broth", "2 cloves garlic", "1 tbsp soy sauce", "1 tsp sesame oil", "salt", "green onions"],
    instructions: [
      "Dice tomatoes into rough chunks. Beat eggs with a pinch of salt.",
      "Heat a little oil in a pot. Sauté garlic 30 seconds, then add tomatoes and cook 3 minutes until softened.",
      "Pour in chicken broth and bring to a boil. Add soy sauce.",
      "Slowly drizzle in the beaten eggs while stirring gently to create ribbons.",
      "Finish with sesame oil. Garnish with sliced green onions.",
    ],
    cookTime: "15 minutes",
    servings: 2,
    difficulty: "Easy",
    cuisine: "Asian",
    dietary: [],
  },
  {
    name: "Avocado Toast with Poached Eggs",
    description: "Creamy avocado on toasted sourdough topped with perfectly poached eggs and chilli flakes. Brunch done right.",
    ingredients: ["2 slices sourdough bread", "1 avocado", "2 eggs", "lemon juice", "chilli flakes", "salt", "black pepper", "white wine vinegar"],
    instructions: [
      "Toast the sourdough until golden and crisp.",
      "Mash avocado with lemon juice, salt and pepper.",
      "Bring a pan of water to a gentle simmer. Add a splash of white wine vinegar.",
      "Crack eggs into small cups. Stir the water to create a whirlpool, then gently slide each egg in. Poach 3 minutes.",
      "Spread avocado on toast. Top with poached eggs, chilli flakes and a crack of black pepper.",
    ],
    cookTime: "15 minutes",
    servings: 2,
    difficulty: "Medium",
    cuisine: "Modern",
    dietary: ["vegetarian"],
  },
  {
    name: "One-Pan Lemon Herb Chicken",
    description: "Juicy chicken thighs roasted with lemon, garlic, and herbs alongside crispy potatoes. A complete meal in one pan.",
    ingredients: ["4 chicken thighs", "4 potatoes", "1 lemon", "4 cloves garlic", "2 tbsp olive oil", "1 tsp dried thyme", "1 tsp dried rosemary", "salt", "black pepper"],
    instructions: [
      "Preheat oven to 200°C (400°F).",
      "Cut potatoes into wedges and toss with 1 tbsp olive oil, salt and pepper in a roasting pan.",
      "Rub chicken thighs with remaining olive oil, garlic, thyme, rosemary, salt and pepper.",
      "Nestle chicken among the potatoes, squeeze lemon over everything and add the spent halves to the pan.",
      "Roast for 40–45 minutes until chicken is golden and potatoes are crispy.",
    ],
    cookTime: "55 minutes",
    servings: 4,
    difficulty: "Easy",
    cuisine: "Mediterranean",
    dietary: [],
  },
  {
    name: "Shakshuka",
    description: "Eggs poached in a spiced tomato and pepper sauce. A bold, flavourful dish perfect for any meal of the day.",
    ingredients: ["6 eggs", "400g canned tomatoes", "1 red bell pepper", "1 onion", "3 cloves garlic", "1 tsp cumin", "1 tsp paprika", "1/2 tsp chilli powder", "olive oil", "salt", "fresh parsley"],
    instructions: [
      "Dice onion and bell pepper. Heat olive oil in a wide, deep pan over medium heat.",
      "Sauté onion until soft, about 5 minutes. Add garlic and spices, cook 1 minute.",
      "Add bell pepper and cook 3 minutes. Pour in canned tomatoes, crushing them with a spoon.",
      "Simmer sauce for 10 minutes until thickened. Season with salt.",
      "Make 6 wells in the sauce and crack an egg into each. Cover and cook 5–8 minutes until whites are set.",
      "Garnish with fresh parsley and serve with crusty bread.",
    ],
    cookTime: "30 minutes",
    servings: 3,
    difficulty: "Easy",
    cuisine: "Middle Eastern",
    dietary: ["vegetarian"],
  },
  {
    name: "Creamy Mushroom Risotto",
    description: "Rich, silky risotto with earthy mushrooms and parmesan. A labour of love that's absolutely worth it.",
    ingredients: ["300g arborio rice", "400g mushrooms", "1 onion", "3 cloves garlic", "1 cup white wine", "1L chicken or vegetable stock", "50g parmesan", "2 tbsp butter", "2 tbsp olive oil", "salt", "black pepper", "fresh thyme"],
    instructions: [
      "Warm stock in a separate pot. Finely dice onion.",
      "Sauté mushrooms in 1 tbsp butter until golden. Set aside.",
      "In a large pan, heat olive oil. Cook onion until translucent. Add garlic and rice, toast 2 minutes.",
      "Pour in wine and stir until absorbed. Add stock one ladle at a time, stirring constantly.",
      "After 18–20 minutes when rice is creamy and just tender, remove from heat.",
      "Stir in remaining butter, parmesan and mushrooms. Season and serve immediately.",
    ],
    cookTime: "35 minutes",
    servings: 4,
    difficulty: "Medium",
    cuisine: "Italian",
    dietary: ["vegetarian"],
  },
  {
    name: "Black Bean Tacos",
    description: "Smoky spiced black beans in warm tortillas with fresh salsa and sour cream. A fast, flavourful meatless dinner.",
    ingredients: ["400g canned black beans", "8 small tortillas", "1 onion", "2 cloves garlic", "1 tsp cumin", "1 tsp smoked paprika", "2 tomatoes", "1 lime", "sour cream", "cheddar cheese", "fresh coriander", "olive oil", "salt"],
    instructions: [
      "Dice onion and tomatoes. Mince garlic.",
      "Sauté onion in olive oil until softened. Add garlic, cumin and paprika. Cook 1 minute.",
      "Add drained black beans with a splash of water. Mash roughly with a fork and cook 5 minutes.",
      "Make salsa: combine diced tomatoes, lime juice, coriander and a pinch of salt.",
      "Warm tortillas in a dry pan. Fill with black beans, fresh salsa, sour cream and grated cheddar.",
    ],
    cookTime: "20 minutes",
    servings: 4,
    difficulty: "Easy",
    cuisine: "Mexican",
    dietary: ["vegetarian"],
  },
  {
    name: "Classic Beef Burger",
    description: "Juicy homemade beef patties with all the classic toppings. Simple to make and always a crowd-pleaser.",
    ingredients: ["500g ground beef", "4 burger buns", "1 onion", "2 tomatoes", "lettuce leaves", "4 slices cheddar", "ketchup", "mustard", "mayonnaise", "salt", "black pepper"],
    instructions: [
      "Divide beef into 4 equal portions. Shape into patties slightly wider than the buns. Season generously with salt and pepper.",
      "Heat a pan or grill to high. Cook patties 3–4 minutes per side for medium.",
      "Add cheese in the last minute of cooking and let it melt.",
      "Toast bun halves cut-side down until golden.",
      "Assemble with sauces, lettuce, tomato and onion.",
    ],
    cookTime: "20 minutes",
    servings: 4,
    difficulty: "Easy",
    cuisine: "American",
    dietary: [],
  },
  {
    name: "Lentil Vegetable Soup",
    description: "A hearty, warming soup packed with lentils and vegetables. Naturally vegan and incredibly satisfying.",
    ingredients: ["200g red lentils", "2 carrots", "2 stalks celery", "1 onion", "3 cloves garlic", "400g canned tomatoes", "1L vegetable stock", "1 tsp cumin", "1 tsp turmeric", "olive oil", "salt", "lemon juice"],
    instructions: [
      "Dice onion, carrots and celery. Mince garlic.",
      "Heat olive oil in a large pot. Sauté onion until soft. Add garlic and spices, cook 1 minute.",
      "Add carrots and celery, cook 3 minutes. Add lentils, canned tomatoes and stock.",
      "Bring to a boil, then simmer 25 minutes until lentils are completely soft.",
      "Squeeze in lemon juice and season with salt. Blend partially if desired for a creamier texture.",
    ],
    cookTime: "40 minutes",
    servings: 4,
    difficulty: "Easy",
    cuisine: "Mediterranean",
    dietary: ["vegan", "vegetarian"],
  },
];

async function seed() {
  const [{ value: existing }] = await db.select({ value: count() }).from(recipesTable);

  if (existing > 0) {
    console.log(`Database already has ${existing} recipes. Skipping seed.`);
    process.exit(0);
  }

  console.log(`Seeding ${starterRecipes.length} starter recipes...`);
  await db.insert(recipesTable).values(starterRecipes);
  console.log("Done.");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
