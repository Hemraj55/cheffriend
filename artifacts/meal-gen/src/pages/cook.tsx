import { useState, useRef, KeyboardEvent } from "react";
import { X, ChefHat, Leaf, DollarSign, MapPin, Sparkles, Clock, Users, Flame, Bookmark, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGenerateRecipes,
  useGetPopularIngredients,
  useSaveRecipe,
  getGetSavedRecipesQueryKey,
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

type CookingMode = "normal" | "budget" | "healthy" | "nepali";

interface Recipe {
  name: string;
  description: string;
  ingredients: string[];
  steps: string[];
  prepTime: string;
  cookTime: string;
  servings: number;
  calories: number;
  caloriesPerServing: number;
  difficulty: "Easy" | "Medium" | "Hard";
  tags: string[];
  estimatedCost: string | null;
}

const MODES: { id: CookingMode; label: string; icon: React.FC<{ className?: string }>; description: string }[] = [
  { id: "normal", label: "Classic", icon: ChefHat, description: "Any style, any cuisine" },
  { id: "budget", label: "Budget", icon: DollarSign, description: "Cheap & filling meals" },
  { id: "healthy", label: "Healthy", icon: Leaf, description: "Nutritious & wholesome" },
  { id: "nepali", label: "Nepali", icon: MapPin, description: "South Asian flavors" },
];

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: "bg-green-100 text-green-800",
  Medium: "bg-yellow-100 text-yellow-800",
  Hard: "bg-red-100 text-red-800",
};

export default function CookPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [mode, setMode] = useState<CookingMode>("normal");
  const [servings, setServings] = useState(2);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [expandedRecipe, setExpandedRecipe] = useState<number | null>(null);
  const [savedRecipes, setSavedRecipes] = useState<Set<number>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: popularData } = useGetPopularIngredients();
  const popularIngredients = popularData?.ingredients ?? [];

  const generateMutation = useGenerateRecipes();
  const saveMutation = useSaveRecipe();

  const addIngredient = (value: string) => {
    const trimmed = value.trim().toLowerCase();
    if (trimmed && !ingredients.includes(trimmed)) {
      setIngredients((prev) => [...prev, trimmed]);
    }
    setInputValue("");
  };

  const removeIngredient = (ingredient: string) => {
    setIngredients((prev) => prev.filter((i) => i !== ingredient));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addIngredient(inputValue);
    } else if (e.key === "Backspace" && inputValue === "" && ingredients.length > 0) {
      setIngredients((prev) => prev.slice(0, -1));
    }
  };

  const handleGenerate = () => {
    if (ingredients.length === 0) {
      toast({ title: "Add at least one ingredient", description: "Tell us what you have in your kitchen." });
      return;
    }
    generateMutation.mutate(
      { data: { ingredients, mode, servings } },
      {
        onSuccess: (data) => {
          setRecipes((data as { recipes: Recipe[]; sessionId: number }).recipes);
          setSessionId((data as { recipes: Recipe[]; sessionId: number }).sessionId);
          setExpandedRecipe(0);
          setSavedRecipes(new Set());
        },
        onError: () => {
          toast({ title: "Failed to generate recipes", description: "Please try again.", variant: "destructive" });
        },
      }
    );
  };

  const handleSave = (recipe: Recipe, index: number) => {
    if (!sessionId) return;
    saveMutation.mutate(
      { data: { sessionId, recipe } },
      {
        onSuccess: () => {
          setSavedRecipes((prev) => new Set([...prev, index]));
          queryClient.invalidateQueries({ queryKey: getGetSavedRecipesQueryKey() });
          toast({ title: `"${recipe.name}" saved!`, description: "Find it in your Saved collection." });
        },
        onError: () => {
          toast({ title: "Failed to save recipe", variant: "destructive" });
        },
      }
    );
  };

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-1">What can I cook?</h2>
        <p className="text-muted-foreground">Add what you have — get recipes instantly.</p>
      </div>

      {/* Ingredient input */}
      <div className="mb-6">
        <label className="block text-sm font-semibold text-foreground mb-2">Your ingredients</label>
        <div
          className="min-h-[56px] flex flex-wrap gap-2 items-center p-3 bg-card border border-border rounded-xl cursor-text focus-within:ring-2 focus-within:ring-ring transition-shadow"
          onClick={() => inputRef.current?.focus()}
          data-testid="ingredient-input-area"
        >
          {ingredients.map((ing) => (
            <span
              key={ing}
              className="inline-flex items-center gap-1 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium"
              data-testid={`ingredient-chip-${ing}`}
            >
              {ing}
              <button
                onClick={(e) => { e.stopPropagation(); removeIngredient(ing); }}
                className="hover:text-primary/70 transition-colors ml-0.5"
                data-testid={`remove-ingredient-${ing}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => { if (inputValue.trim()) addIngredient(inputValue); }}
            placeholder={ingredients.length === 0 ? "Type an ingredient (e.g. alu, dahi, maasu)..." : "Add more..."}
            className="flex-1 min-w-[160px] bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
            data-testid="ingredient-text-input"
          />
        </div>
        <p className="text-xs text-muted-foreground mt-1.5">Press Enter or comma to add each ingredient</p>
      </div>

      {/* Popular ingredients */}
      {popularIngredients.length > 0 && (
        <div className="mb-6 space-y-3">
          {[
            { label: "Common", items: popularIngredients.slice(0, 18) },
            { label: "Nepali / Roman", items: popularIngredients.slice(18) },
          ].map(({ label, items }) => (
            <div key={label}>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{label}</p>
              <div className="flex flex-wrap gap-2">
                {items.map((ing) => (
                  <button
                    key={ing}
                    onClick={() => { if (!ingredients.includes(ing)) setIngredients((prev) => [...prev, ing]); }}
                    disabled={ingredients.includes(ing)}
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-all",
                      ingredients.includes(ing)
                        ? "bg-primary/10 border-primary/20 text-primary cursor-default"
                        : "bg-card border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    )}
                    data-testid={`popular-ingredient-${ing}`}
                  >
                    {!ingredients.includes(ing) && <Plus className="w-3 h-3" />}
                    {ing}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mode selector */}
      <div className="mb-6">
        <label className="block text-sm font-semibold text-foreground mb-2">Cooking style</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {MODES.map(({ id, label, icon: Icon, description }) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={cn(
                "flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all text-center",
                mode === id
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground"
              )}
              data-testid={`mode-${id}`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-semibold text-sm">{label}</span>
              <span className="text-xs opacity-70 leading-tight">{description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Servings */}
      <div className="mb-8 flex items-center gap-4">
        <label className="text-sm font-semibold text-foreground">Servings:</label>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 6, 8].map((n) => (
            <button
              key={n}
              onClick={() => setServings(n)}
              className={cn(
                "w-9 h-9 rounded-lg text-sm font-semibold border transition-all",
                servings === n
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:border-primary/30 hover:text-foreground"
              )}
              data-testid={`servings-${n}`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Generate button */}
      <Button
        onClick={handleGenerate}
        disabled={generateMutation.isPending || ingredients.length === 0}
        className="w-full md:w-auto px-8 py-3 text-base font-semibold"
        data-testid="generate-button"
      >
        {generateMutation.isPending ? (
          <span className="flex items-center gap-2">
            <span className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent" />
            Generating recipes...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Generate Recipes
          </span>
        )}
      </Button>

      {/* Loading skeletons */}
      {generateMutation.isPending && (
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-6">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-full mb-4" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recipe cards */}
      {recipes.length > 0 && !generateMutation.isPending && (
        <div className="mt-8">
          <h3 className="text-xl font-bold text-foreground mb-4">
            {recipes.length} recipes found
          </h3>
          <div className="space-y-4">
            {recipes.map((recipe, index) => {
              const isExpanded = expandedRecipe === index;
              const isSaved = savedRecipes.has(index);

              return (
                <div
                  key={index}
                  className={cn(
                    "bg-card border border-border rounded-2xl overflow-hidden transition-all",
                    isExpanded ? "shadow-md" : "hover:border-primary/30"
                  )}
                  data-testid={`recipe-card-${index}`}
                >
                  {/* Card header */}
                  <div
                    className="p-5 cursor-pointer"
                    onClick={() => setExpandedRecipe(isExpanded ? null : index)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h4 className="font-bold text-lg text-foreground">{recipe.name}</h4>
                          <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", DIFFICULTY_COLORS[recipe.difficulty])}>
                            {recipe.difficulty}
                          </span>
                        </div>
                        <p className="text-muted-foreground text-sm leading-relaxed">{recipe.description}</p>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleSave(recipe, index); }}
                        disabled={isSaved || saveMutation.isPending}
                        className={cn(
                          "flex-shrink-0 p-2 rounded-xl transition-all",
                          isSaved
                            ? "bg-primary/10 text-primary"
                            : "hover:bg-muted text-muted-foreground hover:text-foreground"
                        )}
                        data-testid={`save-recipe-${index}`}
                      >
                        <Bookmark className={cn("w-5 h-5", isSaved && "fill-current")} />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {recipe.prepTime} prep
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {recipe.cookTime} cook
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        {recipe.servings} servings
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Flame className="w-4 h-4" />
                        {recipe.caloriesPerServing} cal/serving
                      </span>
                      {recipe.estimatedCost && (
                        <span className="flex items-center gap-1.5 text-green-700 font-medium">
                          <DollarSign className="w-4 h-4" />
                          {recipe.estimatedCost}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {recipe.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                      ))}
                    </div>
                  </div>

                  {/* Expanded content */}
                  {isExpanded && (
                    <div className="border-t border-border px-5 pb-5">
                      <div className="grid md:grid-cols-2 gap-6 mt-4">
                        <div>
                          <h5 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3">Ingredients</h5>
                          <ul className="space-y-1.5">
                            {recipe.ingredients.map((ing, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                                {ing}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h5 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3">Instructions</h5>
                          <ol className="space-y-3">
                            {recipe.steps.map((step, i) => (
                              <li key={i} className="flex gap-3 text-sm text-foreground">
                                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
                                  {i + 1}
                                </span>
                                <span className="leading-relaxed">{step.replace(/^Step \d+:\s*/i, "")}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          Total: <strong className="text-foreground">{recipe.calories} cal</strong> for {recipe.servings} servings
                        </span>
                        <Button
                          size="sm"
                          variant={isSaved ? "outline" : "default"}
                          onClick={() => handleSave(recipe, index)}
                          disabled={isSaved || saveMutation.isPending}
                          data-testid={`save-recipe-expanded-${index}`}
                        >
                          <Bookmark className={cn("w-4 h-4 mr-1.5", isSaved && "fill-current")} />
                          {isSaved ? "Saved" : "Save Recipe"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {recipes.length === 0 && !generateMutation.isPending && (
        <div className="mt-12 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary/10 mb-4">
            <ChefHat className="w-10 h-10 text-primary" />
          </div>
          <p className="text-lg font-semibold text-foreground mb-1">Ready when you are</p>
          <p className="text-muted-foreground text-sm">Add your ingredients above and hit Generate</p>
        </div>
      )}
    </div>
  );
}
