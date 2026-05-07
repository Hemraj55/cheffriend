import { pgTable, text, serial, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { recipeSessionsTable } from "./recipe-sessions";

export const savedRecipesTable = pgTable("saved_recipes", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => recipeSessionsTable.id),
  recipeName: text("recipe_name").notNull(),
  recipeData: jsonb("recipe_data").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSavedRecipeSchema = createInsertSchema(savedRecipesTable).omit({ id: true, createdAt: true });
export type InsertSavedRecipe = z.infer<typeof insertSavedRecipeSchema>;
export type SavedRecipe = typeof savedRecipesTable.$inferSelect;
