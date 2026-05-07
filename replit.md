# ChefFriend — What Should I Cook?

An AI-powered meal generator that takes your fridge ingredients and instantly generates recipes in Classic, Budget, Healthy, or Nepali style — with calorie estimates, step-by-step instructions, and a save-for-later collection.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port varies)
- `pnpm --filter @workspace/meal-gen run dev` — run the frontend (port varies)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI Integrations (auto-set)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui, served at `/`
- API: Express 5, served at `/api`
- DB: PostgreSQL + Drizzle ORM
- AI: OpenAI via Replit AI Integrations (gpt-5-mini for recipe generation)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for API contract
- `lib/db/src/schema/` — Drizzle table definitions (`recipe-sessions.ts`, `saved-recipes.ts`)
- `artifacts/api-server/src/routes/recipes.ts` — AI generation + CRUD endpoints
- `artifacts/meal-gen/src/pages/` — Cook, Saved, History, Stats pages
- `artifacts/meal-gen/src/index.css` — theme (warm terracotta/orange palette)

## Architecture decisions

- AI recipes generated server-side via OpenAI chat completions (gpt-5-mini), parsed from JSON response
- Ingredient list stored as JSONB in recipe_sessions table; recipe data stored as JSONB in saved_recipes
- No auth — single-user app, all data is shared/global
- Cooking modes (normal/budget/healthy/nepali) change the AI system prompt at generation time
- Calorie estimation done by the AI as part of the recipe JSON output

## Product

- Ingredient input with tag-chip UX and quick-add popular ingredients
- 4 cooking modes: Classic, Budget, Healthy, Nepali
- Configurable servings (1–8)
- AI generates 3 recipes per request with ingredients, steps, calories, difficulty, prep/cook times
- Save recipes to a personal collection with one click
- History of past generation sessions
- Usage stats dashboard

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Re-run codegen after any OpenAPI spec change: `pnpm --filter @workspace/api-spec run codegen`
- AI integration env vars (`AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`) are auto-provisioned by Replit — do not set them manually

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `.local/skills/ai-integrations-openai/SKILL.md` for OpenAI integration details
