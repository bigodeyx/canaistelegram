import { createFileRoute, Outlet, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ShieldCheck, ListChecks, History, LogOut, Upload, Rocket, PartyPopper } from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Painel Admin — GruposTelegram" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const { user, isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  if (loading) return <div className="p-10 text-center text-muted-foreground">Carregando...</div>;
  if (!user) return null;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-muted-foreground" />
        <h1 className="mt-4 font-display text-2xl font-bold">Acesso restrito</h1>
        <p className="mt-2 text-sm text-muted-foreground">Sua conta ({user.email}) não possui permissão de administrador.</p>
        <p className="mt-4 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          Para liberar acesso, peça a um administrador para inserir seu usuário na tabela <code>user_roles</code> com o papel <code>admin</code>, ou se este é o primeiro acesso, adicione manualmente seu user_id no backend.
        </p>
        <p className="mt-2 break-all text-[10px] text-muted-foreground">Seu user_id: {user.id}</p>
        <button onClick={async () => { await signOut(); navigate({ to: "/" }); }} className="mt-6 rounded-lg border border-border px-4 py-2 text-sm">Sair</button>
      </div>
    );
  }

  const tabs = [
    { to: "/admin", label: "Moderação", icon: ListChecks, exact: true },
    { to: "/admin/importar", label: "Importar", icon: Upload, exact: false },
    { to: "/admin/impulsionamentos", label: "Impulsionamentos", icon: Rocket, exact: false },
    { to: "/admin/obrigado", label: "Página de obrigado", icon: PartyPopper, exact: false },
    { to: "/admin/historico", label: "Histórico", icon: History, exact: false },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Painel administrativo</h1>
          <p className="text-sm text-muted-foreground">Aprove, reprove e gerencie submissões de canais.</p>
        </div>
        <button onClick={async () => { await signOut(); navigate({ to: "/" }); }} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary">
          <LogOut className="h-4 w-4" /> Sair
        </button>
      </div>

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
        {tabs.map((t) => {
          const active = t.exact ? path === t.to : path.startsWith(t.to);
          return (
            <Link key={t.to} to={t.to} className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
              <t.icon className="h-4 w-4" /> {t.label}
            </Link>
          );
        })}
      </div>

      <Outlet />
    </div>
  );
}
