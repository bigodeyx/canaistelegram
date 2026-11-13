import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type OAuthResult = { data: any; error: { message: string } | null };
const oauth = () => (supabase.auth as unknown as { oauth: {
  getAuthorizationDetails: (id: string) => Promise<OAuthResult>;
  approveAuthorization: (id: string) => Promise<OAuthResult>;
  denyAuthorization: (id: string) => Promise<OAuthResult>;
} }).oauth;

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  head: () => ({ meta: [{ title: "Autorizar conexão — GruposTelegram" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Pedido de autorização inválido.");
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login", search: { next: location.pathname + location.searchStr } });
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.search).get("authorization_id")!;
    const { data, error } = await oauth().getAuthorizationDetails(id);
    if (error) throw new Error(error.message);
    const immediate = data?.redirect_url ?? data?.redirect_to;
    if (immediate && !data?.client) throw redirect({ href: immediate });
    const { data: s } = await supabase.auth.getSession();
    return { details: data, email: s.session?.user.email ?? "" };
  },
  component: Consent,
  errorComponent: ({ error }) => (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-xl font-bold">Não foi possível carregar a autorização</h1>
      <p className="mt-2 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
    </main>
  ),
});

function Consent() {
  const { details, email } = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const client = details?.client?.name ?? "um aplicativo";
  const scopes = String(details?.scope ?? "").split(" ").filter(Boolean);

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const { data, error } = approve ? await oauth().approveAuthorization(authorization_id) : await oauth().denyAuthorization(authorization_id);
    if (error) { setBusy(false); setError(error.message); return; }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) { setBusy(false); setError("O servidor não retornou um endereço de retorno."); return; }
    window.location.href = target;
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <h1 className="font-display text-2xl font-bold">Conectar {client} ao GruposTelegram</h1>
        <p className="mt-2 text-sm text-muted-foreground">Isso permite que {client} use este site como você ({email}).</p>
        {details?.redirect_uri && <p className="mt-3 break-all text-xs text-muted-foreground">Retorno: {details.redirect_uri}</p>}
        <ul className="mt-4 space-y-1 text-sm">
          {scopes.map((s) => (
            <li key={s}>• {s === "email" ? "Compartilhar seu e-mail" : s === "profile" ? "Compartilhar seu perfil básico" : s === "openid" ? "Confirmar sua identidade" : `Permissão adicional: ${s}`}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">Isso não ignora as permissões do site.</p>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        <div className="mt-6 flex gap-2">
          <button disabled={busy} onClick={() => decide(true)} className="flex-1 rounded-lg bg-gradient-hero px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50">Aprovar</button>
          <button disabled={busy} onClick={() => decide(false)} className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-medium disabled:opacity-50">Cancelar conexão</button>
        </div>
      </div>
    </main>
  );
}
