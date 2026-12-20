import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Check, X, Trash2, ExternalLink, Clock, CheckCircle2, XCircle, Pencil, Rocket, Star, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminChannelEditor, type EditableAdminChannel } from "@/components/AdminChannelEditor";
import { boostOrderLabel, paidHighlightRunning } from "@/lib/highlight";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [
    { title: "Moderação de grupos — GruposTelegram" },
    { name: "description", content: "Gerencie e edite os grupos e canais cadastrados no GruposTelegram." },
    { property: "og:title", content: "Moderação de grupos — GruposTelegram" },
    { property: "og:description", content: "Gerencie e edite os grupos e canais cadastrados no GruposTelegram." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminModeration,
});

type Status = "pending" | "approved" | "rejected";
type Tab = Status | "review";

function AdminModeration() {
  const [tab, setTab] = useState<Tab>("pending");
  const [editing, setEditing] = useState<EditableAdminChannel | null>(null);
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: channels = [], isLoading } = useQuery({
    queryKey: ["admin-channels", tab],
    queryFn: async () => {
      if (tab === "review") {
        // Groups that went live through a payment and were never looked at by an admin.
        const { data, error } = await supabase
          .from("channel_reviews")
          .select("reason, created_at, channels:channel_id(*, categories(name))")
          .is("reviewed_at", null)
          .order("created_at", { ascending: true });
        if (error) throw error;
        return (data ?? []).map((r: any) => r.channels).filter(Boolean);
      }
      const { data, error } = await supabase
        .from("channels")
        .select("*, categories(name)")
        .eq("status", tab)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Paid orders per group: days waiting for approval, and whether anything was paid.
  const { data: orders = [] } = useQuery({
    queryKey: ["admin-channel-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("boosts")
        .select("channel_id, status, days, created_at, activated_at, expires_at")
        .in("status", ["paid", "refund_requested"]);
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: reviewCount = 0 } = useQuery({
    queryKey: ["admin-review-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("channel_reviews")
        .select("channel_id", { count: "exact", head: true })
        .is("reviewed_at", null);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const waitingDays = (channelId: string) =>
    orders
      .filter((o) => o.channel_id === channelId && boostOrderLabel(o) === "paid_awaiting_approval")
      .reduce((sum, o) => sum + o.days, 0);
  const refundAsked = (channelId: string) =>
    orders.some((o) => o.channel_id === channelId && o.status === "refund_requested");

  const list = tab === "pending"
    ? [...channels].sort((a: any, b: any) => Number(waitingDays(b.id) > 0) - Number(waitingDays(a.id) > 0))
    : channels;

  function refresh() {
    qc.invalidateQueries({ queryKey: ["admin-channels"] });
    qc.invalidateQueries({ queryKey: ["admin-channel-orders"] });
    qc.invalidateQueries({ queryKey: ["admin-review-count"] });
    qc.invalidateQueries({ queryKey: ["admin-boosts"] });
  }

  async function logAction(channel: any, action: string, reason?: string) {
    if (!user) return;
    let modName = user?.email ?? "admin";
    const { data: prof } = await supabase.from("profiles").select("display_name").eq("user_id", user.id).maybeSingle();
    if (prof?.display_name) modName = prof.display_name;
    await supabase.from("moderation_logs").insert({
      channel_id: channel.id,
      channel_title: channel.title,
      action,
      reason: reason || null,
      moderator_id: user.id,
      moderator_name: modName,
    });
  }

  async function closeReview(channel: any, outcome: "kept" | "rejected") {
    if (!user) return;
    await supabase
      .from("channel_reviews")
      .update({ reviewed_at: new Date().toISOString(), reviewed_by: user.id, outcome })
      .eq("channel_id", channel.id)
      .is("reviewed_at", null);
  }

  async function setStatus(channel: any, status: Status, reason?: string) {
    const days = status === "approved" ? waitingDays(channel.id) : 0;
    const change = status === "rejected" ? { status, rejection_reason: reason?.trim() || null } : { status };
    const { error } = await supabase.from("channels").update(change).eq("id", channel.id);
    if (error) return toast.error(error.message);
    await logAction(channel, status === "approved" ? "approved" : "rejected", reason);
    await closeReview(channel, status === "approved" ? "kept" : "rejected");
    if (status === "approved") toast.success(days > 0 ? `Canal aprovado — ${days} dias de destaque iniciados` : "Canal aprovado");
    else toast.success(waitingDays(channel.id) > 0 ? "Canal reprovado — o pagamento fica como crédito ou reembolso" : "Canal reprovado");
    refresh();
  }

  async function keepAfterReview(channel: any) {
    await closeReview(channel, "kept");
    await logAction(channel, "reviewed");
    toast.success("Revisão concluída — o grupo continua no ar");
    refresh();
  }

  async function setEditorial(channel: any, on: boolean) {
    // The database records who turned the editorial highlight on or off.
    const { error } = await supabase.from("channels").update({ is_editorial: on }).eq("id", channel.id);
    if (error) return toast.error(error.message);
    toast.success(on ? "Destaque editorial ligado" : "Destaque editorial desligado");
    refresh();
  }

  async function removeChannel(channel: any) {
    if (!confirm(`Excluir definitivamente "${channel.title}"?`)) return;
    const { error } = await supabase.from("channels").delete().eq("id", channel.id);
    if (error) return toast.error(error.message);
    await logAction(channel, "deleted");
    toast.success("Canal excluído");
    refresh();
  }

  const tabs: { value: Tab; label: string; icon: any }[] = [
    { value: "pending", label: "Pendentes", icon: Clock },
    { value: "approved", label: "Aprovados", icon: CheckCircle2 },
    { value: "rejected", label: "Reprovados", icon: XCircle },
    { value: "review", label: `Revisar impulsionados${reviewCount ? ` (${reviewCount})` : ""}`, icon: ShieldAlert },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.value} onClick={() => setTab(t.value)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${tab === t.value ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === "review" && (
        <p className="mb-4 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          Estes grupos foram ao ar por pagamento, sem análise. Confira cada um: mantenha no ar ou reprove. Os períodos já contratados continuam valendo enquanto o grupo estiver aprovado.
        </p>
      )}

      {isLoading ? (
        <div className="rounded-xl border border-border p-10 text-center text-muted-foreground">Carregando...</div>
      ) : list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">Nenhum canal nesta categoria.</div>
      ) : (
        <div className="space-y-3">
          {list.map((c: any) => {
            const days = waitingDays(c.id);
            const paidRunning = c.status === "approved" && paidHighlightRunning(c);
            return (
            <div key={c.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                  <h3 className="break-words font-semibold">{c.title}</h3>
                    {c.is_adult && <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-destructive">+18</span>}
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">{c.type}</span>
                    {c.categories?.name && <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{c.categories.name}</span>}
                    {days > 0 && <span className="inline-flex items-center gap-1 rounded bg-green-600/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-green-600"><Rocket className="h-3 w-3" /> Pago · {days} dias na aprovação</span>}
                    {refundAsked(c.id) && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-600">Reembolso solicitado</span>}
                    {c.is_editorial && <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary"><Star className="h-3 w-3" /> Editorial</span>}
                    {paidRunning && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">Destaque pago até {new Date(c.featured_until).toLocaleDateString("pt-BR")}</span>}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
                  {c.status === "rejected" && c.rejection_reason && <p className="mt-1 text-xs text-destructive">Motivo: {c.rejection_reason}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <a href={c.telegram_url} target="_blank" rel="noreferrer" className="inline-flex min-w-0 max-w-full items-center gap-1 text-primary hover:underline">
                      <ExternalLink className="h-3 w-3 shrink-0" /> <span className="break-all">{c.telegram_url}</span>
                    </a>
                    {c.submitter_email && <span>por {c.submitter_email}</span>}
                    <span>{new Date(c.created_at).toLocaleString("pt-BR")}</span>
                  </div>
                </div>
                <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(c)}>
                    <Pencil className="h-3.5 w-3.5" /> Editar
                  </Button>
                  {tab === "review" && (
                    <button onClick={() => keepAfterReview(c)} className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700">
                      <Check className="h-3.5 w-3.5" /> Manter no ar
                    </button>
                  )}
                  {tab === "approved" && (
                    <button onClick={() => setEditorial(c, !c.is_editorial)} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-secondary">
                      <Star className="h-3.5 w-3.5" /> {c.is_editorial ? "Tirar destaque editorial" : "Destaque editorial"}
                    </button>
                  )}
                  {tab !== "approved" && tab !== "review" && (
                    <button onClick={() => setStatus(c, "approved")} className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700">
                      <Check className="h-3.5 w-3.5" /> Aprovar
                    </button>
                  )}
                  {tab !== "rejected" && (
                    <button onClick={() => { const r = prompt("Motivo da reprovação (o dono verá este texto):"); if (r === null) return; setStatus(c, "rejected", r); }} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
                      <X className="h-3.5 w-3.5" /> Reprovar
                    </button>
                  )}
                  <button onClick={() => removeChannel(c)} className="inline-flex items-center gap-1 rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-destructive-foreground hover:opacity-90">
                    <Trash2 className="h-3.5 w-3.5" /> Excluir
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
      {editing && <AdminChannelEditor key={editing.id} channel={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
