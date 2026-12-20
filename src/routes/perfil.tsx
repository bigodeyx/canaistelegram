import { QRCodeSVG } from "qrcode.react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { checkBoostStatus, createBoostCheckout } from "@/lib/boost.functions";
import { BOOST_ORDER_TEXT, boostOrderLabel, canRequestRefund, paidHighlightRunning } from "@/lib/highlight";
import { User as UserIcon, Plus, ExternalLink, Clock, CheckCircle2, XCircle, LogOut, Eye, Pencil, Trash2, Copy, Rocket, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const editSchema = z.object({
  title: z.string().trim().min(3, "Título muito curto").max(100, "Título muito longo"),
  description: z.string().trim().min(20, "Descrição muito curta").max(1000, "Descrição muito longa"),
  telegram_url: z
    .string()
    .trim()
    .max(2000, "O link é muito longo")
    .regex(/^https?:\/\/\S+$/i, "Link inválido — use uma URL completa (https://...)"),
});

const boostSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome").max(120),
  email: z.string().trim().email("Informe um e-mail válido").max(200),
  document: z.string().trim().min(11, "Informe seu CPF").max(20),
  phone: z.string().trim().min(10, "Informe seu telefone").max(20),
});

type ChannelRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: string;
  status: string;
  telegram_url: string;
  views: number;
  votes_up: number;
  is_adult: boolean;
  created_at: string;
  category_id: string;
  featured_until?: string | null;
  rejection_reason?: string | null;
  categories?: { name?: string; slug?: string } | null;
};

type OrderRow = {
  id: string;
  channel_id: string;
  status: string;
  days: number;
  created_at: string;
  activated_at: string | null;
  expires_at: string | null;
};

type PixPayment = {
  boostId: string;
  transactionHash: string;
  pixCode: string | null;
  pixQrCode: string | null;
  amountCents: number;
  days: number;
  status: "pending" | "paid";
  /** True when the item is approved, so the paid days are already running. */
  live: boolean;
};

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil — GruposTelegram" },
      { name: "description", content: "Gerencie seus canais e grupos cadastrados no GruposTelegram." },
      { property: "og:title", content: "Meu perfil — GruposTelegram" },
      { property: "og:description", content: "Gerencie seus canais e grupos cadastrados no GruposTelegram." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PerfilPage,
});

function PerfilPage() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createBoost = useServerFn(createBoostCheckout);
  const checkStatus = useServerFn(checkBoostStatus);
  const [editing, setEditing] = useState<ChannelRow | null>(null);
  const [form, setForm] = useState({ title: "", description: "", telegram_url: "" });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ChannelRow | null>(null);
  const [boosting, setBoosting] = useState<ChannelRow | null>(null);
  const [boostForm, setBoostForm] = useState({ name: "", email: "", document: "", phone: "" });
  const [creatingBoost, setCreatingBoost] = useState(false);
  const [payment, setPayment] = useState<PixPayment | null>(null);
  const [refunding, setRefunding] = useState<{ order: OrderRow; title: string } | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [requestingRefund, setRequestingRefund] = useState(false);

  const openEdit = (channel: ChannelRow) => {
    setForm({ title: channel.title, description: channel.description, telegram_url: channel.telegram_url });
    setEditing(channel);
  };

  const openBoost = (channel: ChannelRow) => {
    setBoosting(channel);
    setPayment(null);
    setBoostForm({ name: "", email: user?.email ?? "", document: "", phone: "" });
  };

  const handleSave = async () => {
    if (!editing) return;
    const parsed = editSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Dados inválidos");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("channels")
      .update({ ...parsed.data, status: "pending" })
      .eq("id", editing.id);
    setSaving(false);
    if (error) {
      toast.error("Não foi possível salvar as alterações");
      return;
    }
    toast.success("Alterações salvas! O item voltou para análise.");
    setEditing(null);
    queryClient.invalidateQueries({ queryKey: ["my-channels"] });
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const { error } = await supabase.from("channels").delete().eq("id", deleting.id);
    if (error) {
      toast.error(error.message.includes("pagamentos registrados")
        ? "Este item tem pagamentos registrados e não pode ser excluído."
        : "Não foi possível excluir");
      return;
    }
    toast.success("Item excluído");
    setDeleting(null);
    queryClient.invalidateQueries({ queryKey: ["my-channels"] });
  };

  const handleBoost = async () => {
    if (!boosting) return;
    const parsed = boostSchema.safeParse(boostForm);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Confira seus dados");
      return;
    }
    setCreatingBoost(true);
    try {
      const result = await createBoost({ data: { channelId: boosting.id, ...parsed.data } });
      setPayment({ ...result, status: "pending", live: false });
      toast.success("Pix gerado. Faça o pagamento para garantir o destaque.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível gerar o Pix");
    } finally {
      setCreatingBoost(false);
    }
  };

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!payment || payment.status === "paid") return;
    const timer = window.setInterval(async () => {
      try {
        const result = await checkStatus({ data: { boostId: payment.boostId } });
        if (result.status === "paid") {
          setPayment((current) => (current ? { ...current, status: "paid", live: result.live } : current));
          queryClient.invalidateQueries({ queryKey: ["my-channels"] });
          queryClient.invalidateQueries({ queryKey: ["my-boosts"] });
          toast.success(result.live
            ? "Pagamento confirmado! Seu item está em destaque."
            : "Pagamento confirmado! O destaque começa quando o item for aprovado.");
        }
      } catch {
        // The next interval will retry while the Pix remains pending.
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [payment, checkStatus, queryClient]);

  const { data: channels, isLoading } = useQuery<ChannelRow[]>({
    queryKey: ["my-channels", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("channels")
        .select("id, slug, title, description, type, status, telegram_url, views, votes_up, is_adult, created_at, category_id, featured_until, rejection_reason, categories:category_id(name, slug)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as ChannelRow[]) ?? [];
    },
  });

  const { data: orders } = useQuery<OrderRow[]>({
    queryKey: ["my-boosts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("boosts")
        .select("id, channel_id, status, days, created_at, activated_at, expires_at")
        .eq("user_id", user.id)
        .in("status", ["paid", "refund_requested", "refunded"])
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const handleRefundRequest = async () => {
    if (!refunding) return;
    setRequestingRefund(true);
    const reason = refundReason.trim();
    const { error } = await supabase.rpc("request_boost_refund", {
      _boost_id: refunding.order.id,
      ...(reason ? { _reason: reason } : {}),
    });
    setRequestingRefund(false);
    if (error) {
      toast.error("Não foi possível pedir o reembolso. Tente novamente.");
      return;
    }
    toast.success("Pedido de reembolso enviado. Avisaremos quando for concluído.");
    setRefunding(null);
    setRefundReason("");
    queryClient.invalidateQueries({ queryKey: ["my-boosts"] });
  };

  if (loading || !user) {
    return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-muted-foreground">Carregando...</div>;
  }

  const counts = {
    total: channels?.length || 0,
    approved: channels?.filter((c) => c.status === "approved").length || 0,
    pending: channels?.filter((c) => c.status === "pending").length || 0,
    rejected: channels?.filter((c) => c.status === "rejected").length || 0,
  };

  const qrImage = payment?.pixQrCode && (payment.pixQrCode.startsWith("data:") || payment.pixQrCode.startsWith("http"))
    ? payment.pixQrCode
    : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground">
            <UserIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">Meu perfil</h1>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/enviar" className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-hero px-4 py-2.5 text-sm font-semibold text-primary-foreground">
            <Plus className="h-4 w-4" /> Cadastrar novo
          </Link>
          <button onClick={() => signOut().then(() => navigate({ to: "/" }))} className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-secondary">
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total" value={counts.total} />
        <Stat label="Aprovados" value={counts.approved} tone="success" />
        <Stat label="Em análise" value={counts.pending} tone="warning" />
        <Stat label="Reprovados" value={counts.rejected} tone="danger" />
      </div>

      <div className="mt-8">
        <h2 className="font-display text-xl font-bold">Meus canais e grupos</h2>
        <p className="text-sm text-muted-foreground">Acompanhe o status de cada submissão.</p>

        <div className="mt-4 space-y-3">
          {isLoading && <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">Carregando...</div>}
          {!isLoading && counts.total === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
              <p className="text-muted-foreground">Você ainda não cadastrou nenhum canal ou grupo.</p>
              <Link to="/enviar" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                <Plus className="h-4 w-4" /> Cadastrar agora
              </Link>
            </div>
          )}
          {channels?.map((c) => {
            const mine = (orders ?? []).filter((o) => o.channel_id === c.id);
            const waiting = mine.filter((o) => boostOrderLabel(o) === "paid_awaiting_approval");
            const waitingDays = waiting.reduce((sum, o) => sum + o.days, 0);
            const refundable = mine.find((o) => canRequestRefund(o, c.status));
            const refundInProgress = mine.some((o) => o.status === "refund_requested");
            const running = c.status === "approved" && paidHighlightRunning(c);
            return (
            <div key={c.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base">{c.type === "channel" ? "📢" : "👥"}</span>
                  <h3 className="truncate font-semibold">{c.title}</h3>
                  <StatusBadge status={c.status} />
                  {c.is_adult && <span className="rounded-full bg-adult/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-adult">+18</span>}
                  {running && c.featured_until && <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-success"><Rocket className="h-3 w-3" /> Em destaque até {new Date(c.featured_until).toLocaleDateString("pt-BR")}</span>}
                  {waitingDays > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-600"><Rocket className="h-3 w-3" /> {BOOST_ORDER_TEXT.paid_awaiting_approval} · {waitingDays} dias</span>}
                  {refundInProgress && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">{BOOST_ORDER_TEXT.refund_requested}</span>}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
                {c.status === "rejected" && (
                  <p className="mt-2 rounded-lg bg-destructive/5 p-2 text-xs text-destructive">
                    {c.rejection_reason ? `Motivo da reprovação: ${c.rejection_reason}. ` : "Este item foi reprovado. "}
                    Corrija em "Editar" para reenviar à análise{refundable ? ", mantendo o destaque pago, ou peça o reembolso." : "."}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  {c.categories?.name && <span>{c.categories.name}</span>}
                  <span>{new Date(c.created_at).toLocaleDateString("pt-BR")}</span>
                  {c.status === "approved" && <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {c.views}</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {c.status === "approved" && (
                  <Link to="/canal/$slug" params={{ slug: c.slug }} className="rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary">Ver página</Link>
                )}
                <button type="button" onClick={() => { navigator.clipboard.writeText(c.telegram_url); toast.success("Link copiado"); }} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary">
                  <Copy className="h-3 w-3" /> Copiar
                </button>
                <a href={c.telegram_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/15">
                  <ExternalLink className="h-3 w-3" /> Telegram
                </a>
                {c.status !== "rejected" && <Button type="button" size="sm" onClick={() => openBoost(c)} className="bg-success text-success-foreground hover:bg-success/90"><Rocket className="h-3.5 w-3.5" /> Impulsionar</Button>}
                {refundable && <button type="button" onClick={() => { setRefundReason(""); setRefunding({ order: refundable, title: c.title }); }} className="rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary">Pedir reembolso</button>}
                <button type="button" onClick={() => openEdit(c)} className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">
                  <Pencil className="h-3 w-3" /> Editar
                </button>
                <button type="button" onClick={() => setDeleting(c)} className="inline-flex items-center gap-1 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/20">
                  <Trash2 className="h-3 w-3" /> Excluir
                </button>
              </div>
            </div>
            );
          })}
        </div>
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Editar item</DialogTitle><DialogDescription>Após salvar, o item volta para análise antes de ficar público novamente.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="edit-title">Título</Label><Input id="edit-title" value={form.title} maxLength={100} onChange={(e) => setForm((current) => ({ ...current, title: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label htmlFor="edit-desc">Descrição</Label><Textarea id="edit-desc" rows={5} value={form.description} maxLength={1000} onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label htmlFor="edit-url">Link do Telegram</Label><Input id="edit-url" value={form.telegram_url} maxLength={2000} placeholder="https://t.me/seucanal" onChange={(e) => setForm((current) => ({ ...current, telegram_url: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button type="button" disabled={saving} onClick={handleSave}>{saving ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!boosting} onOpenChange={(open) => { if (!open) { setBoosting(null); setPayment(null); } }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Rocket className="h-5 w-5 text-success" /> Impulsionar item</DialogTitle>
            <DialogDescription>Seu {boosting?.type === "group" ? "grupo" : "canal"} fica em destaque por 30 dias. Valor único: <strong>R$ 9,90</strong>.</DialogDescription>
          </DialogHeader>
          {!payment ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-success/30 bg-success/5 p-4 text-sm text-muted-foreground">{boosting?.status === "approved"
                ? "Os 30 dias começam quando o pagamento for confirmado e somam aos dias que você já tiver."
                : "Este item ainda está em análise: os 30 dias começam quando ele for aprovado. Se for reprovado, você pode corrigir e reenviar ou pedir reembolso."}</div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="boost-name">Nome completo</Label><Input id="boost-name" value={boostForm.name} onChange={(e) => setBoostForm((current) => ({ ...current, name: e.target.value }))} /></div>
                <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="boost-email">E-mail</Label><Input id="boost-email" type="email" value={boostForm.email} onChange={(e) => setBoostForm((current) => ({ ...current, email: e.target.value }))} /></div>
                <div className="space-y-1.5"><Label htmlFor="boost-document">CPF</Label><Input id="boost-document" inputMode="numeric" placeholder="Somente números" value={boostForm.document} onChange={(e) => setBoostForm((current) => ({ ...current, document: e.target.value }))} /></div>
                <div className="space-y-1.5"><Label htmlFor="boost-phone">Celular</Label><Input id="boost-phone" inputMode="tel" placeholder="(11) 99999-9999" value={boostForm.phone} onChange={(e) => setBoostForm((current) => ({ ...current, phone: e.target.value }))} /></div>
              </div>
              <DialogFooter><Button type="button" variant="outline" onClick={() => setBoosting(null)}>Cancelar</Button><Button type="button" disabled={creatingBoost} onClick={handleBoost}>{creatingBoost ? <><Loader2 className="animate-spin" /> Gerando Pix...</> : <><Rocket /> Gerar Pix de R$ 9,90</>}</Button></DialogFooter>
            </div>
          ) : (
            <div className="space-y-5">
              {payment.status === "paid" ? (
                <div className="rounded-xl border border-success/30 bg-success/5 p-6 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-success" /><h3 className="mt-3 font-semibold">Pagamento confirmado</h3><p className="mt-1 text-sm text-muted-foreground">{payment.live ? `O destaque de ${boosting?.title} já está ativo.` : `Os 30 dias de destaque de ${boosting?.title} começam quando o item for aprovado.`}</p></div>
              ) : (
                <>
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-center"><p className="font-semibold">Aguardando pagamento Pix</p><p className="mt-1 text-sm text-muted-foreground">O status é atualizado automaticamente.</p></div>
                  {qrImage ? <div className="flex justify-center"><img src={qrImage} alt="QR Code para pagamento Pix" className="h-56 w-56 rounded-lg border border-border p-2" /></div> : payment?.pixCode ? <div className="flex justify-center"><div className="rounded-lg border border-border bg-background p-3" style={{ background: "#fff" }}><QRCodeSVG value={payment.pixCode} size={208} aria-label="QR Code para pagamento Pix" /></div></div> : null}
                  {payment.pixCode && <div className="space-y-2"><Label htmlFor="pix-code">Pix copia e cola</Label><div className="flex gap-2"><Input id="pix-code" readOnly value={payment.pixCode} /><Button type="button" variant="outline" size="icon" aria-label="Copiar código Pix" onClick={() => { navigator.clipboard.writeText(payment.pixCode ?? ""); toast.success("Código Pix copiado"); }}><Copy /></Button></div></div>}
                  {!payment.pixCode && !qrImage && <p className="text-sm text-destructive">O gateway não retornou os dados visuais do Pix. Tente gerar uma nova cobrança.</p>}
                </>
              )}
              <DialogFooter><Button type="button" variant="outline" onClick={() => { setBoosting(null); setPayment(null); }}>{payment.status === "paid" ? "Fechar" : "Fechar e pagar depois"}</Button></DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!refunding} onOpenChange={(open) => { if (!open && !requestingRefund) setRefunding(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pedir reembolso</DialogTitle>
            <DialogDescription>O destaque pago de {refunding?.title} ainda não foi usado. Ao pedir o reembolso, ele deixa de valer e o valor é devolvido pela nossa equipe.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="refund-reason">Motivo (opcional)</Label>
            <Textarea id="refund-reason" rows={3} maxLength={500} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={requestingRefund} onClick={() => setRefunding(null)}>Cancelar</Button>
            <Button type="button" disabled={requestingRefund} onClick={handleRefundRequest}>{requestingRefund ? "Enviando..." : "Confirmar pedido"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir "{deleting?.title}"?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "success" | "warning" | "danger" }) {
  const color = tone === "success" ? "text-success" : tone === "warning" ? "text-amber-500" : tone === "danger" ? "text-destructive" : "text-foreground";
  return <div className="rounded-2xl border border-border bg-card p-4"><div className={`font-display text-2xl font-bold ${color}`}>{value}</div><div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div></div>;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") return <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-success"><CheckCircle2 className="h-3 w-3" /> Aprovado</span>;
  if (status === "rejected") return <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-destructive"><XCircle className="h-3 w-3" /> Reprovado</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-600"><Clock className="h-3 w-3" /> Em análise</span>;
}
