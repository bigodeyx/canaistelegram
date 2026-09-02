import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Rocket, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/admin/impulsionamentos")({
  head: () => ({ meta: [{ title: "Impulsionamentos — Admin" }, { name: "robots", content: "noindex" }] }),
  component: AdminBoosts,
});

function brl(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function AdminBoosts() {
  const { data: boosts = [], isLoading } = useQuery({
    queryKey: ["admin-boosts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("boosts")
        .select("*, channels:channel_id(title, slug, is_featured, featured_until, status)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  const paid = boosts.filter((b) => b.status === "paid");
  const active = paid.filter((b) => b.expires_at && new Date(b.expires_at) > new Date());
  const revenue = paid.reduce((sum, b) => sum + (b.amount_cents || 0), 0);

  const stats = [
    { label: "Ativos agora", value: active.length },
    { label: "Pagos (total)", value: paid.length },
    { label: "Pendentes", value: boosts.filter((b) => b.status === "pending").length },
    { label: "Receita", value: brl(revenue) },
  ];

  return (
    <div>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-3">
            <div className="text-lg font-bold">{s.value}</div>
            <div className="text-xs text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-border p-10 text-center text-muted-foreground">Carregando...</div>
      ) : boosts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">Nenhum impulsionamento ainda.</div>
      ) : (
        <div className="space-y-3">
          {boosts.map((b) => {
            const ch = b.channels;
            const isActive = b.status === "paid" && b.expires_at && new Date(b.expires_at) > new Date();
            return (
              <div key={b.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Rocket className="h-4 w-4 text-primary" />
                      <h3 className="font-semibold">{ch?.title ?? "Canal removido"}</h3>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${b.status === "paid" ? "bg-green-600/15 text-green-600" : "bg-amber-500/15 text-amber-600"}`}>
                        {b.status === "paid" ? "pago" : b.status}
                      </span>
                      {isActive ? (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">em destaque</span>
                      ) : b.status === "paid" ? (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">expirado</span>
                      ) : null}
                      {ch && !ch.is_featured && b.status === "paid" && (
                        <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-destructive">canal não marcado</span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>{brl(b.amount_cents)} · {b.days} dias</span>
                      <span>criado {new Date(b.created_at).toLocaleString("pt-BR")}</span>
                      {b.paid_at && <span>pago {new Date(b.paid_at).toLocaleString("pt-BR")}</span>}
                      {b.expires_at && <span>expira {new Date(b.expires_at).toLocaleString("pt-BR")}</span>}
                      {b.transaction_hash && <span className="break-all">tx {b.transaction_hash}</span>}
                    </div>
                  </div>
                  {ch?.slug && (
                    <a href={`/canal/${ch.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-secondary">
                      <ExternalLink className="h-3.5 w-3.5" /> Ver página
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
