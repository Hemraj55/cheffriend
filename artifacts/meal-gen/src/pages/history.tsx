import { Clock, ChefHat, Leaf, DollarSign, MapPin } from "lucide-react";
import {
  useGetRecipeHistory,
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface RecipeSession {
  id: number;
  ingredients: string[];
  mode: string;
  recipeCount: number;
  createdAt: string;
}

const MODE_ICONS: Record<string, React.FC<{ className?: string }>> = {
  normal: ChefHat,
  budget: DollarSign,
  healthy: Leaf,
  nepali: MapPin,
};

const MODE_LABELS: Record<string, string> = {
  normal: "Classic",
  budget: "Budget",
  healthy: "Healthy",
  nepali: "Nepali",
};

const MODE_COLORS: Record<string, string> = {
  normal: "bg-amber-100 text-amber-800",
  budget: "bg-green-100 text-green-800",
  healthy: "bg-emerald-100 text-emerald-800",
  nepali: "bg-orange-100 text-orange-800",
};

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function HistoryPage() {
  const { data: history, isLoading } = useGetRecipeHistory();
  const sessions = (history as RecipeSession[] | undefined) ?? [];

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-1">Generation History</h2>
        <p className="text-muted-foreground">Your recent recipe generations</p>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && sessions.length === 0 && (
        <div className="text-center mt-16">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-muted mb-4">
            <Clock className="w-10 h-10 text-muted-foreground" />
          </div>
          <p className="text-lg font-semibold text-foreground mb-1">No history yet</p>
          <p className="text-muted-foreground text-sm">Start generating recipes to see your history here</p>
        </div>
      )}

      {!isLoading && sessions.length > 0 && (
        <div className="space-y-3">
          {sessions.map((session) => {
            const Icon = MODE_ICONS[session.mode] ?? ChefHat;
            const modeLabel = MODE_LABELS[session.mode] ?? session.mode;
            const modeColor = MODE_COLORS[session.mode] ?? "bg-gray-100 text-gray-800";

            return (
              <div
                key={session.id}
                className="bg-card border border-border rounded-xl p-4 hover:border-primary/30 transition-colors"
                data-testid={`history-session-${session.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={cn("flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center mt-0.5", modeColor)}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", modeColor)}>
                          {modeLabel} mode
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {session.recipeCount} recipe{session.recipeCount !== 1 ? "s" : ""} generated
                        </span>
                      </div>
                      <p className="text-sm text-foreground leading-relaxed">
                        <span className="text-muted-foreground">Ingredients: </span>
                        {session.ingredients.join(", ")}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground flex-shrink-0 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {timeAgo(session.createdAt)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
