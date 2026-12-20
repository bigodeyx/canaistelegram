import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminVerifyBoostPayment } from "@/lib/boost.functions";
import { BOOST_ORDER_TEXT, boostOrderLabel, type BoostOrderLabel } from "@/lib/highlight";
import { Rocket, ExternalLink, RefreshCw, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/admin/impulsionamentos")({
  head: () => ({ meta: [{ title: "Impulsionamentos — Admin" }, { name: "robots", content: "noindex" }] }),
  component: AdminBoosts,
});

function brl(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const TONE: Record<BoostOrderLabel, string> = {
  awaiting_payment: "bg-amber-500/15 text-amber-600",
  order_expired: "bg-muted text-muted-foreground",
  paid_awaiting_approval: "bg-green-600/15 text-green-600",
  running: "bg-primary/10 text-primary",
  ended: "bg-muted text-muted-foreground",
  refund_requested: "bg-destructive/10 text-destructive",
  refunded: "bg-muted text-muted-foreground",
};

type Filter = "all" | "refunds" | "waiting";

function AdminBoosts() {
  const qc = useQueryClient();
  const verify = useServerFn(adminVerifyBoostPayment);
  const [filter, setFilter] = useState<Filter>("all");
  const [checking, setChecking] = useState<string | null>(null);
  const [refunding, setRefunding] = useState<any | null>(null);
  const [form, setForm] = useState({ amount: "", reference: "", reason: "" });
  const [saving, setSaving] = useState(false);

  const { data: boosts = [], isLoading } = useQuery({
    queryKey: ["admin-boosts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("boosts")
        .select("*, channels:channel_id(title, slug, status)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  // Order status describes the payment history, not the public placement of the group.
  const labelled = boosts.map((b) => ({ b, label: boostOrderLabel(b) }));
  const received = boosts.filter((b) => b.status === "paid" || b.status === "refund_requested");
  const refundsAsked = labelled.filter((x) => x.label === "refund_requested");
  const waiting = labelled.filter((x) => x.label === "paid_awaiting_approval");

  const stats = [
    { label: "Em destaque agora", value: labelled.filter((x) => x.label === "running").length },
    { label: "Pagos aguardando aprovação", value: waiting.length },
    { label: "Reembolsos a fazer", value: refundsAsked.length },
    { label: "Receita (sem reembolsados)", value: brl(received.reduce((sum, b) => sum + (b.amount_cents || 0), 0)) },
  ];

  const shown = filter === "refunds" ? refundsAsked : filter === "waiting" ? waiting : labelled;

  async function recheck(b: any) {
    setChecking(b.id);
    try {
      const result = await verify({ data: { boostId: b.id } });
      toast[result.status === "paid" ? "success" : "info"](result.status === "paid" ? "Pagamento confirmado na WiinPay" : "A WiinPay ainda não confirma este pagamento");
      qc.invalidateQueries({ queryKey: ["admin-boosts"] });
      qc.invalidateQueries({ queryKey: ["admin-channel-orders"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível consultar");
    } finally {
      setChecking(null);
    }
  }

  function openRefund(b: any) {
    setForm({ amount: (b.amount_cents / 100).toFixed(2).replace(".", ","), reference: "", reason: b.refund_reason ?? "" });
    setRefunding(b);
  }

  async function saveRefund() {
    if (!refunding) return;
    const cents = Math.round(Number(form.amount.replace(/\./g, "").replace(",", ".")) * 100);
    if (!Number.isFinite(cents) || cents <= 0) return toast.error("Informe o valor devolvido");
    if (form.reference.trim().length < 3) return toast.error("Informe o comprovante ou identificador do reembolso");
    setSaving(true);
    const reason = form.reason.trim();
    const { error } = await supabase.rpc("register_boost_refund", {
      _boost_id: refunding.id,
      _amount_cents: cents,
      _reference: form.reference.trim(),
      ...(reason ? { _reason: reason } : {}),
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Reembolso registrado");
    setRefunding(null);
    qc.invalidateQueries({ queryKey: ["admin-boosts"] });
    qc.invalidateQueries({ queryKey: ["admin-channel-orders"] });
    qc.invalidateQueries({ queryKey: ["admin-channels"] });
  }

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "Todos" },
    { value: "waiting", label: `Aguardando aprovação (${waiting.length})` },
    { value: "refunds", label: `Reembolsos a fazer (${refundsAsked.length})` },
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

      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button key={f.value} onClick={() => setFilter(f.value)} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${filter === f.value ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
            {f.label}
          </button>
        ))}
      </div>
      {filter === "refunds" && (
        <p className="mb-4 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          Faça a devolução no painel da WiinPay e depois registre aqui o valor e o comprovante. Cada pedido aceita um único registro.
        </p>
      )}

      {isLoading ? (
        <div className="rounded-xl border border-border p-10 text-center text-muted-foreground">Carregando...</div>
      ) : shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">Nenhum pedido aqui.</div>
      ) : (
        <div className="space-y-3">
          {shown.map(({ b, label }) => {
            const ch = b.channels;
            const unpaid = label === "awaiting_payment" || label === "order_expired";
            const refundable = b.status === "paid" || b.status === "refund_requested";
            return (
              <div key={b.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Rocket className="h-4 w-4 text-primary" />
                      <h3 className="font-semibold">{ch?.title ?? "Canal removido"}</h3>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${TONE[label]}`}>{BOOST_ORDER_TEXT[label]}</span>
                      {ch && ch.status !== "approved" && (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">
                          grupo {ch.status === "rejected" ? "reprovado" : "em análise"}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>{brl(b.amount_cents)} · {b.days} dias</span>
                      <span>criado {new Date(b.created_at).toLocaleString("pt-BR")}</span>
                      {b.paid_at && <span>pago {new Date(b.paid_at).toLocaleString("pt-BR")}</span>}
                      {b.starts_at && <span>início {new Date(b.starts_at).toLocaleDateString("pt-BR")}</span>}
                      {b.expires_at && <span>término {new Date(b.expires_at).toLocaleDateString("pt-BR")}</span>}
                      {b.transaction_hash && <span className="break-all">tx {b.transaction_hash}</span>}
                    </div>
                    {(b.refund_requested_at || b.refunded_at) && (
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        {b.refund_requested_at && <span>reembolso pedido {new Date(b.refund_requested_at).toLocaleString("pt-BR")}</span>}
                        {b.refund_reason && <span>motivo: {b.refund_reason}</span>}
                        {b.refunded_at && <span>devolvido {brl(b.refund_amount_cents ?? 0)} em {new Date(b.refunded_at).toLocaleString("pt-BR")}</span>}
                        {b.refund_reference && <span className="break-all">comprovante {b.refund_reference}</span>}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
                    {unpaid && b.transaction_hash && (
                      <Button variant="outline" size="sm" disabled={checking === b.id} onClick={() => recheck(b)}>
                        <RefreshCw className={`h-3.5 w-3.5 ${checking === b.id ? "animate-spin" : ""}`} /> Conferir pagamento
                      </Button>
                    )}
                    {refundable && (
                      <Button variant="outline" size="sm" onClick={() => openRefund(b)}>
                        <Undo2 className="h-3.5 w-3.5" /> Registrar reembolso
                      </Button>
                    )}
                    {ch?.slug && ch.status === "approved" && (
                      <a href={`/canal/${ch.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-secondary">
                        <ExternalLink className="h-3.5 w-3.5" /> Ver página
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!refunding} onOpenChange={(open) => { if (!open && !saving) setRefunding(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar reembolso</DialogTitle>
            <DialogDescription>
              {refunding?.channels?.title ?? "Pedido"} · pago {refunding ? brl(refunding.amount_cents) : ""}. Registre somente depois de devolver o valor no painel da WiinPay. Se o destaque estiver em uso, ele é encerrado.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="refund-amount">Valor devolvido (R$)</Label><Input id="refund-amount" inputMode="decimal" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label htmlFor="refund-reference">Comprovante ou identificador</Label><Input id="refund-reference" maxLength={200} value={form.reference} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label htmlFor="refund-admin-reason">Motivo</Label><Textarea id="refund-admin-reason" rows={3} maxLength={500} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => setRefunding(null)}>Cancelar</Button>
            <Button type="button" disabled={saving} onClick={saveRefund}>{saving ? "Salvando..." : "Registrar reembolso"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
