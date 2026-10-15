import { Link } from "@tanstack/react-router";
import { Send, Plus, Search, ShieldCheck, User as UserIcon, LogOut, LogIn } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { SideMenu } from "@/components/SideMenu";

export function Header() {
  const { isAdmin, user, signOut } = useAuth();
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-hero shadow-glow transition-transform group-hover:scale-105">
            <Send className="h-4 w-4 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight">Canais<span className="text-primary">Telegram</span></span>
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Diretório Telegram</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link to="/grupos" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground" activeProps={{ className: "text-foreground bg-secondary" }}>Grupos</Link>
          <Link to="/categorias" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground" activeProps={{ className: "text-foreground bg-secondary" }}>Categorias</Link>
          <Link to="/blog" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground" activeProps={{ className: "text-foreground bg-secondary" }}>Blog</Link>
          <Link to="/sobre" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground" activeProps={{ className: "text-foreground bg-secondary" }}>Sobre</Link>
          {isAdmin && (
            <Link to="/admin" className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-primary transition hover:bg-secondary">
              <ShieldCheck className="h-4 w-4" /> Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <SideMenu />
          <Link to="/categorias" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:text-foreground md:hidden">
            <Search className="h-4 w-4" />
          </Link>
          {user ? (
            <>
              <Link to="/perfil" className="hidden items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-secondary sm:inline-flex">
                <UserIcon className="h-4 w-4" /> Meu perfil
              </Link>
              <Link to="/perfil" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground sm:hidden">
                <UserIcon className="h-4 w-4" />
              </Link>
              <button onClick={() => signOut()} title="Sair" className="hidden h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:text-foreground sm:inline-flex">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link to="/login" className="hidden items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-secondary sm:inline-flex">
              <LogIn className="h-4 w-4" /> Entrar
            </Link>
          )}
          <Link to="/enviar" aria-label="Cadastrar canal" title="Cadastrar canal" className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-gradient-hero text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 sm:h-auto sm:w-auto sm:px-4 sm:py-2">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Cadastrar canal</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
