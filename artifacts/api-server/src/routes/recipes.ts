import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, recipeSessionsTable, savedRecipesTable } from "@workspace/db";
import {
  GenerateRecipesBody,
  DeleteSavedRecipeParams,
  SaveRecipeBody,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

const POPULAR_INGREDIENTS = [
  // common english
  "eggs", "rice", "tomato", "onion", "garlic", "chicken", "potato",
  "spinach", "flour", "milk", "butter", "pasta", "noodles",
  "soy sauce", "tofu", "lemon", "chili", "cheese",
  // nepali roman
  "alu", "dahi", "dal", "maasu", "machha", "saag", "ghiu",
  "bhat", "jeera", "lasun", "adhuwa", "methi", "timur", "jimbu",
  "achar", "sukuti", "gundruk", "chhoyla", "sel roti", "chatamari",
  "simi", "gajar", "ch'yau", "bhede khursani", "paneer",
];

router.post("/recipes/generate", async (req, res): Promise<void> => {
  const parsed = GenerateRecipesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, mode, servings = 2 } = parsed.data;

  const modeInstructions: Record<string, string> = {
    normal: "Create delicious, practical recipes using the provided ingredients.",
    budget: "Create budget-friendly recipes that minimize cost. Focus on cheap, filling meals. Include estimated cost in USD per serving.",
    healthy: "Create healthy, nutritious recipes. Emphasize nutritional balance, low calories where possible, and wholesome ingredients.",
    nepali: "Create traditional Nepali/South Asian recipes or fusion recipes with Nepali flavors. Include dishes like dal bhat, momos, gundruk, sel roti variations, or curries with Nepali spices.",
  };

  const prompt = `You are an expert chef who understands both English and Nepali ingredient names written in Roman script. Some ingredients may be given in Nepali Roman script — for example: "alu" means potato, "dahi" means yogurt, "bhat" means cooked rice, "maasu" means meat, "machha" means fish, "saag" means leafy greens, "ghiu" means clarified butter (ghee), "jeera" means cumin, "lasun" means garlic, "adhuwa" means ginger, "methi" means fenugreek, "timur" means Sichuan pepper (Nepali pepper), "jimbu" means Himalayan herb, "achar" means pickle, "sukuti" means dried meat, "gundruk" means fermented dried greens, "chhoyla" means grilled/spiced meat, "sel roti" means Nepali ring bread, "chatamari" means Nepali rice crepe, "simi" means beans, "gajar" means carrot, "ch'yau" means mushrooms, "bhede khursani" means bell pepper, "paneer" means fresh Indian/Nepali cheese. Treat all such names correctly when creating recipes.

Generate exactly 3 unique and delicious recipes using primarily these ingredients: ${ingredients.join(", ")}.

Mode: ${mode} - ${modeInstructions[mode] || modeInstructions.normal}
Servings: ${servings}

For each recipe, provide detailed instructions and accurate calorie estimates.

Respond ONLY with valid JSON in this exact format:
{
  "recipes": [
    {
      "name": "Recipe Name",
      "description": "Brief appetizing description",
      "ingredients": ["1 cup rice", "2 eggs", ...],
      "steps": ["Step 1: ...", "Step 2: ...", ...],
      "prepTime": "10 minutes",
      "cookTime": "20 minutes",
      "servings": ${servings},
      "calories": 450,
      "caloriesPerServing": 225,
      "difficulty": "Easy",
      "tags": ["tag1", "tag2"],
      "estimatedCost": "${mode === "budget" ? "$2.50 per serving" : null}"
    }
  ]
}

The difficulty must be exactly "Easy", "Medium", or "Hard".
Make sure calories and caloriesPerServing are integers.
estimatedCost should be null unless in budget mode.`;

  let aiResponse: string;
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    });
    aiResponse = completion.choices[0]?.message?.content ?? "{}";
  } catch (err) {
    req.log.error({ err }, "AI generation failed");
    res.status(500).json({ error: "Failed to generate recipes" });
    return;
  }

  let recipes;
  try {
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    const jsonStr = jsonMatch ? jsonMatch[0] : aiResponse;
    const parsed2 = JSON.parse(jsonStr);
    recipes = parsed2.recipes;
  } catch (err) {
    req.log.error({ err, aiResponse }, "Failed to parse AI response");
    res.status(500).json({ error: "Failed to parse recipe response" });
    return;
  }

  const [session] = await db.insert(recipeSessionsTable).values({
    ingredients,
    mode,
    recipeCount: recipes.length,
  }).returning();

  res.json({ recipes, sessionId: session.id });
});

router.get("/recipes/history", async (req, res): Promise<void> => {
  const sessions = await db
    .select()
    .from(recipeSessionsTable)
    .orderBy(desc(recipeSessionsTable.createdAt))
    .limit(20);

  res.json(sessions.map(s => ({
    id: s.id,
    ingredients: s.ingredients as string[],
    mode: s.mode,
    recipeCount: s.recipeCount,
    createdAt: s.createdAt.toISOString(),
  })));
});

router.get("/recipes/popular-ingredients", async (_req, res): Promise<void> => {
  res.json({ ingredients: POPULAR_INGREDIENTS });
});

router.post("/recipes/save", async (req, res): Promise<void> => {
  const parsed = SaveRecipeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { sessionId, recipe, notes } = parsed.data;

  const [saved] = await db.insert(savedRecipesTable).values({
    sessionId,
    recipeName: recipe.name,
    recipeData: recipe as Record<string, unknown>,
    notes: notes ?? null,
  }).returning();

  res.status(201).json({
    id: saved.id,
    sessionId: saved.sessionId,
    recipeName: saved.recipeName,
    recipeData: saved.recipeData,
    notes: saved.notes,
    createdAt: saved.createdAt.toISOString(),
  });
});

router.get("/recipes/saved", async (_req, res): Promise<void> => {
  const saved = await db
    .select()
    .from(savedRecipesTable)
    .orderBy(desc(savedRecipesTable.createdAt));

  res.json(saved.map(s => ({
    id: s.id,
    sessionId: s.sessionId,
    recipeName: s.recipeName,
    recipeData: s.recipeData,
    notes: s.notes,
    createdAt: s.createdAt.toISOString(),
  })));
});

router.delete("/recipes/saved/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = DeleteSavedRecipeParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [deleted] = await db
    .delete(savedRecipesTable)
    .where(eq(savedRecipesTable.id, parsed.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Saved recipe not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/recipes/stats", async (_req, res): Promise<void> => {
  const [totalGen] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(recipeSessionsTable);

  const [totalSaved] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(savedRecipesTable);

  const modeRows = await db
    .select({
      mode: recipeSessionsTable.mode,
      count: sql<number>`count(*)::int`,
    })
    .from(recipeSessionsTable)
    .groupBy(recipeSessionsTable.mode)
    .orderBy(desc(sql`count(*)`))
    .limit(1);

  const recentSessions = await db
    .select()
    .from(recipeSessionsTable)
    .orderBy(desc(recipeSessionsTable.createdAt))
    .limit(5);

  res.json({
    totalGenerations: totalGen?.count ?? 0,
    totalSaved: totalSaved?.count ?? 0,
    popularMode: modeRows[0]?.mode ?? "normal",
    topIngredients: POPULAR_INGREDIENTS.slice(0, 10),
    recentActivity: recentSessions.map(s => ({
      id: s.id,
      ingredients: s.ingredients as string[],
      mode: s.mode,
      recipeCount: s.recipeCount,
      createdAt: s.createdAt.toISOString(),
    })),
  });
});

export default router;
