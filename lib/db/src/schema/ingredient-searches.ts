import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const ingredientSearchesTable = pgTable("ingredient_searches", {
  id: serial("id").primaryKey(),
  ingredient: text("ingredient").notNull(),
  count: integer("count").notNull().default(1),
  lastSearchedAt: timestamp("last_searched_at").defaultNow().notNull(),
});

export type IngredientSearch = typeof ingredientSearchesTable.$inferSelect;
