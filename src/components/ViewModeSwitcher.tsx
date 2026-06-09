import { useViewMode } from "@/hooks/useViewMode";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Shield, Star, User, Eye, Sparkles } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function ViewModeSwitcher({ compact = false }: { compact?: boolean }) {
  const { realAdmin } = useIsAdmin();
  const { mode, setMode } = useViewMode();
  if (!realAdmin) return null;

  const cur =
    mode === "admin" ? { icon: Shield, label: "Admin", cls: "text-destructive" } :
    mode === "ultimate" ? { icon: Sparkles, label: "Ultimate", cls: "text-[hsl(270_80%_65%)]" } :
    mode === "premium" ? { icon: Star, label: "Premium", cls: "text-accent" } :
    { icon: User, label: "Regular", cls: "text-muted-foreground" };
  const Icon = cur.icon;

  const pick = (m: typeof mode) => {
    setMode(m);
    toast.success(`Viewing as ${m === "admin" ? "Admin" : m === "ultimate" ? "Ultimate user" : m === "premium" ? "Premium user" : "Regular user"}`);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={compact ? "sm" : "default"} className={`gap-2 ${cur.cls} border-current/40`}>
          <Eye className="w-3.5 h-3.5" />
          <Icon className="w-3.5 h-3.5" />
          {!compact && <span className="text-xs font-bold uppercase tracking-wider">{cur.label}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-[10px] uppercase tracking-widest">View as…</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => pick("admin")} className="gap-2">
          <Shield className="w-4 h-4 text-destructive" /> Admin (full powers)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => pick("ultimate")} className="gap-2">
          <Sparkles className="w-4 h-4 text-[hsl(270_80%_65%)]" /> Ultimate user
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => pick("premium")} className="gap-2">
          <Star className="w-4 h-4 text-accent" /> Premium user
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => pick("regular")} className="gap-2">
          <User className="w-4 h-4 text-muted-foreground" /> Regular user
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
