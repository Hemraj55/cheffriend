import { Link, useLocation } from "wouter";
import { UtensilsCrossed, BookHeart, History, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Cook", icon: UtensilsCrossed },
    { href: "/saved", label: "Saved", icon: BookHeart },
    { href: "/history", label: "History", icon: History },
    { href: "/stats", label: "Stats", icon: BarChart3 },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      <nav className="md:w-64 border-r border-border bg-card flex-shrink-0 p-4 flex flex-col sticky top-0 md:h-screen">
        <div className="flex items-center gap-3 px-2 py-4 mb-6">
          <div className="bg-primary/10 p-2 rounded-xl text-primary">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-xl leading-none text-primary">ChefFriend</h1>
            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">What to cook?</span>
          </div>
        </div>

        <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
          {links.map((link) => {
            const isActive = location === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
