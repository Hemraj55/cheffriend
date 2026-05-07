import { useState } from "react";
import { Bookmark, Trash2, Clock, Users, Flame, ChevronDown, ChevronUp } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetSavedRecipes,
  useDeleteSavedRecipe,
  getGetSavedRecipesQueryKey,
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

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

interface SavedRecipe {
  id: number;
  sessionId: number;
  recipeName: string;
  recipeData: Recipe;
  notes: string | null;
  createdAt: string;
}

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: "bg-green-100 text-green-800",
  Medium: "bg-yellow-100 text-yellow-800",
  Hard: "bg-red-100 text-red-800",
};

export default function SavedPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: savedRecipes, isLoading } = useGetSavedRecipes();
  const deleteMutation = useDeleteSavedRecipe();

  const handleDelete = (id: number, name: string) => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSavedRecipesQueryKey() });
        if (expandedId === id) setExpandedId(null);
        toast({ title: `"${name}" removed from saved` });
      },
      onError: () => {
        toast({ title: "Failed to delete recipe", variant: "destructive" });
      },
    });
  };

  const recipes = (savedRecipes as SavedRecipe[] | undefined) ?? [];

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-1">Saved Recipes</h2>
          <p className="text-muted-foreground">Your personal recipe collection</p>
        </div>
        {recipes.length > 0 && (
          <span className="text-sm font-semibold text-muted-foreground bg-muted px-3 py-1 rounded-full">
            {recipes.length} saved
          </span>
        )}
      </div>

      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-6">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-full mb-4" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && recipes.length === 0 && (
        <div className="text-center mt-16">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-muted mb-4">
            <Bookmark className="w-10 h-10 text-muted-foreground" />
          </div>
          <p className="text-lg font-semibold text-foreground mb-1">Nothing saved yet</p>
          <p className="text-muted-foreground text-sm">Generate recipes and save the ones you love</p>
        </div>
      )}

      {!isLoading && recipes.length > 0 && (
        <div className="space-y-4">
          {recipes.map((saved) => {
            const recipe = saved.recipeData;
            const isExpanded = expandedId === saved.id;
            const savedDate = new Date(saved.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });

            return (
              <div
                key={saved.id}
                className="bg-card border border-border rounded-2xl overflow-hidden"
                data-testid={`saved-recipe-${saved.id}`}
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h4 className="font-bold text-lg text-foreground">{recipe.name}</h4>
                        <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", DIFFICULTY_COLORS[recipe.difficulty])}>
                          {recipe.difficulty}
                        </span>
                      </div>
                      <p className="text-muted-foreground text-sm leading-relaxed">{recipe.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : saved.id)}
                        className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        data-testid={`expand-saved-${saved.id}`}
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDelete(saved.id, recipe.name)}
                        disabled={deleteMutation.isPending}
                        className="p-2 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        data-testid={`delete-saved-${saved.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      {recipe.prepTime} + {recipe.cookTime}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      {recipe.servings} servings
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Flame className="w-4 h-4" />
                      {recipe.caloriesPerServing} cal/serving
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto">Saved {savedDate}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {recipe.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                </div>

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
                    {saved.notes && (
                      <div className="mt-4 pt-4 border-t border-border">
                        <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Notes:</span> {saved.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
