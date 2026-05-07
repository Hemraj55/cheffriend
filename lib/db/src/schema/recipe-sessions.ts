import { pgTable, text, serial, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const recipeSessionsTable = pgTable("recipe_sessions", {
  id: serial("id").primaryKey(),
  ingredients: jsonb("ingredients").notNull().$type<string[]>(),
  mode: text("mode").notNull(),
  recipeCount: integer("recipe_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRecipeSessionSchema = createInsertSchema(recipeSessionsTable).omit({ id: true, createdAt: true });
export type InsertRecipeSession = z.infer<typeof insertRecipeSessionSchema>;
export type RecipeSession = typeof recipeSessionsTable.$inferSelect;
