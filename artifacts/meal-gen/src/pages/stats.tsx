import { BarChart3, Sparkles, Bookmark, TrendingUp, ChefHat, Leaf, DollarSign, MapPin, Clock } from "lucide-react";
import {
  useGetRecipeStats,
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

interface RecipeStats {
  totalGenerations: number;
  totalSaved: number;
  popularMode: string;
  topIngredients: string[];
  recentActivity: RecipeSession[];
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

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function StatsPage() {
  const { data: statsData, isLoading } = useGetRecipeStats();
  const stats = statsData as RecipeStats | undefined;

  const StatCard = ({
    icon: Icon,
    label,
    value,
    sub,
    colorClass,
  }: {
    icon: React.FC<{ className?: string }>;
    label: string;
    value: string | number;
    sub?: string;
    colorClass: string;
  }) => (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className={cn("inline-flex items-center justify-center w-10 h-10 rounded-xl mb-3", colorClass)}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-3xl font-bold text-foreground mb-0.5">{value}</div>
      <div className="text-sm font-semibold text-foreground">{label}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto">
        <div className="mb-8">
          <Skeleton className="h-9 w-48 mb-2" />
          <Skeleton className="h-5 w-64" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-5">
              <Skeleton className="h-10 w-10 rounded-xl mb-3" />
              <Skeleton className="h-8 w-16 mb-1" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const popularModeIcon = MODE_ICONS[stats?.popularMode ?? "normal"] ?? ChefHat;
  const popularModeLabel = MODE_LABELS[stats?.popularMode ?? "normal"] ?? stats?.popularMode ?? "—";

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-1">Your Stats</h2>
        <p className="text-muted-foreground">How you've been using ChefFriend</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <StatCard
          icon={Sparkles}
          label="Recipes Generated"
          value={stats?.totalGenerations ?? 0}
          sub="total AI generations"
          colorClass="bg-primary/10 text-primary"
        />
        <StatCard
          icon={Bookmark}
          label="Recipes Saved"
          value={stats?.totalSaved ?? 0}
          sub="in your collection"
          colorClass="bg-secondary/20 text-secondary-foreground"
        />
        <div className="bg-card border border-border rounded-2xl p-5 col-span-2 md:col-span-1">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl mb-3 bg-accent/20 text-accent-foreground">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="text-xl font-bold text-foreground mb-0.5 flex items-center gap-2">
            {(() => {
              const Icon = popularModeIcon;
              return <Icon className="w-5 h-5" />;
            })()}
            {popularModeLabel}
          </div>
          <div className="text-sm font-semibold text-foreground">Favorite Mode</div>
          <div className="text-xs text-muted-foreground mt-0.5">most used cooking style</div>
        </div>
      </div>

      {/* Top ingredients */}
      {stats?.topIngredients && stats.topIngredients.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5 mb-6">
          <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            Popular Ingredients
          </h3>
          <div className="flex flex-wrap gap-2">
            {stats.topIngredients.map((ing, i) => (
              <span
                key={ing}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm font-medium border",
                  i === 0
                    ? "bg-primary text-primary-foreground border-primary"
                    : i < 3
                    ? "bg-primary/10 text-primary border-primary/20"
                    : "bg-muted text-muted-foreground border-border"
                )}
                data-testid={`top-ingredient-${ing}`}
              >
                {i < 3 && <span className="mr-1 opacity-70">#{i + 1}</span>}
                {ing}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recent activity */}
      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5">
          <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            Recent Activity
          </h3>
          <div className="space-y-3">
            {stats.recentActivity.map((session) => {
              const Icon = MODE_ICONS[session.mode] ?? ChefHat;
              const modeLabel = MODE_LABELS[session.mode] ?? session.mode;
              return (
                <div key={session.id} className="flex items-center gap-3" data-testid={`recent-activity-${session.id}`}>
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">
                      {session.ingredients.slice(0, 4).join(", ")}
                      {session.ingredients.length > 4 && ` +${session.ingredients.length - 4} more`}
                    </p>
                    <p className="text-xs text-muted-foreground">{modeLabel} • {session.recipeCount} recipes</p>
                  </div>
                  <span className="text-xs text-muted-foreground flex-shrink-0">{timeAgo(session.createdAt)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(!stats || (stats.totalGenerations === 0)) && (
        <div className="text-center mt-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-muted mb-4">
            <BarChart3 className="w-10 h-10 text-muted-foreground" />
          </div>
          <p className="text-lg font-semibold text-foreground mb-1">No data yet</p>
          <p className="text-muted-foreground text-sm">Generate some recipes to see your stats</p>
        </div>
      )}
    </div>
  );
}
