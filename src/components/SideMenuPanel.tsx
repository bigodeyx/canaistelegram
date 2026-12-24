import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { MoreVertical, LogIn, Plus, User as UserIcon, ShieldCheck, LogOut, Info, Layers, Home, Trophy, Clock, Flame } from "lucide-react";
import { getCategoryIcon } from "@/lib/category-icons";

export function SideMenuPanel() {
  // Mounted only after the visitor requests the menu.
  const [open, setOpen] = useState(true);
  const { user, isAdmin, signOut } = useAuth();

  const { data: cats } = useQuery({
    queryKey: ["categories"],
    enabled: open,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          aria-label="Abrir menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:text-foreground"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[85vw] max-w-sm overflow-y-auto p-0">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle className="text-left font-display">Menu</SheetTitle>
        </SheetHeader>

        <nav className="flex flex-col px-2 pt-2">
          {[
            { to: "/", label: "Início", icon: Home },
            { to: "/grupos", label: "Melhores grupos", icon: Trophy, search: { sort: "top" } },
            { to: "/grupos", label: "Atualizados", icon: Clock, search: { sort: "new" } },
            { to: "/grupos", label: "Populares", icon: Flame, search: { sort: "popular" } },
            { to: "/categorias", label: "Categorias", icon: Layers },
            { to: "/sobre", label: "Sobre", icon: Info },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                search={(item as any).search}
                onClick={close}
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-foreground transition hover:bg-secondary"
                activeProps={{ className: "bg-secondary text-primary" }}
              >
                <Icon className="h-4 w-4 text-muted-foreground" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-col gap-2 p-4">
          <Link to="/enviar" onClick={close} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-hero px-4 py-3 text-sm font-semibold text-primary-foreground shadow-glow">
            <Plus className="h-4 w-4" /> Enviar grupo
          </Link>
          {user ? (
            <>
              <Link to="/perfil" onClick={close} className="flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground hover:bg-secondary">
                <UserIcon className="h-4 w-4" /> Meu perfil
              </Link>
              <button onClick={() => { signOut(); close(); }} className="flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground hover:bg-secondary">
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </>
          ) : (
            <Link to="/login" onClick={close} className="flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground hover:bg-secondary">
              <LogIn className="h-4 w-4" /> Entrar / Cadastrar
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" onClick={close} className="flex items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary">
              <ShieldCheck className="h-4 w-4" /> Admin
            </Link>
          )}
        </div>

        <div className="border-t border-border px-2 pb-6">
          <p className="px-3 pt-4 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Categorias</p>
          <ul className="flex flex-col">
            {(cats || []).map((c) => {
              const Icon = getCategoryIcon(c.icon);
              return (
                <li key={c.id} className="border-b border-border/50 last:border-0">
                  <Link
                    to="/categoria/$slug"
                    params={{ slug: c.slug }}
                    onClick={close}
                    className="flex items-center gap-3 px-3 py-3 text-sm transition hover:bg-secondary"
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${c.is_adult ? "bg-adult text-adult-foreground" : "bg-secondary text-foreground"}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className={`flex-1 ${c.is_adult ? "text-adult font-medium" : "text-foreground"}`}>{c.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  );
}
