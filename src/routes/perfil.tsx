import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createBoostCheckout, checkBoostStatus } from "@/lib/boost.functions";
import { User as UserIcon, Plus, ExternalLink, Clock, CheckCircle2, XCircle, LogOut, Eye, Pencil, Trash2, Copy, Rocket, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";


const editSchema = z.object({
  title: z.string().trim().min(3, "Título muito curto").max(100, "Título muito longo"),
  description: z.string().trim().min(20, "Descrição muito curta").max(1000, "Descrição muito longa"),
  telegram_url: z
    .string()
    .trim()
    .max(300)
    .regex(/^https:\/\/(t\.me|telegram\.me|telegram\.dog)\/[A-Za-z0-9_+/-]+$/, "Link inválido do Telegram"),
});

export const Route = createFileRoute("/perfil")({
  head: () => ({ meta: [{ title: "Meu perfil — CanaisTelegram" }] }),
  component: PerfilPage,
});

function PerfilPage() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ title: "", description: "", telegram_url: "" });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<any | null>(null);

  const openEdit = (c: any) => {
    setForm({ title: c.title, description: c.description, telegram_url: c.telegram_url });
    setEditing(c);
  };

  const handleSave = async () => {
    if (!editing) return;
    const parsed = editSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || "Dados inválidos");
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
      toast.error("Não foi possível excluir");
      return;
    }
    toast.success("Item excluído");
    setDeleting(null);
    queryClient.invalidateQueries({ queryKey: ["my-channels"] });
  };


  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  const { data: channels, isLoading } = useQuery({
    queryKey: ["my-channels", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select("id, slug, title, description, type, status, telegram_url, views, votes_up, is_adult, created_at, category_id, categories:category_id(name, slug)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (loading || !user) {
    return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-muted-foreground">Carregando...</div>;
  }

  const counts = {
    total: channels?.length || 0,
    approved: channels?.filter((c) => c.status === "approved").length || 0,
    pending: channels?.filter((c) => c.status === "pending").length || 0,
    rejected: channels?.filter((c) => c.status === "rejected").length || 0,
  };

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
          {channels?.map((c: any) => (
            <div key={c.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base">{c.type === "channel" ? "📢" : "👥"}</span>
                  <h3 className="truncate font-semibold">{c.title}</h3>
                  <StatusBadge status={c.status} />
                  {c.is_adult && <span className="rounded-full bg-adult/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-adult">+18</span>}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  {c.categories?.name && <span>{c.categories.name}</span>}
                  <span>{new Date(c.created_at).toLocaleDateString("pt-BR")}</span>
                  {c.status === "approved" && <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {c.views}</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {c.status === "approved" && (
                  <Link to="/canal/$slug" params={{ slug: c.slug }} className="rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary">
                    Ver página
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(c.telegram_url);
                    toast.success("Link copiado");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary"
                >
                  <Copy className="h-3 w-3" /> Copiar
                </button>
                <a href={c.telegram_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/15">
                  <ExternalLink className="h-3 w-3" /> Telegram
                </a>
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Pencil className="h-3 w-3" /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(c)}
                  className="inline-flex items-center gap-1 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/20"
                >
                  <Trash2 className="h-3 w-3" /> Excluir
                </button>
              </div>

            </div>
          ))}
        </div>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar item</DialogTitle>
            <DialogDescription>Após salvar, o item volta para análise antes de ficar público novamente.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-title">Título</Label>
              <Input id="edit-title" value={form.title} maxLength={100} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-desc">Descrição</Label>
              <Textarea id="edit-desc" rows={5} value={form.description} maxLength={1000} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-url">Link do Telegram</Label>
              <Input id="edit-url" value={form.telegram_url} maxLength={300} placeholder="https://t.me/seucanal" onChange={(e) => setForm((f) => ({ ...f, telegram_url: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-secondary">
              Cancelar
            </button>
            <button type="button" disabled={saving} onClick={handleSave} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir "{deleting?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );

}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "success" | "warning" | "danger" }) {
  const color =
    tone === "success" ? "text-success" :
    tone === "warning" ? "text-amber-500" :
    tone === "danger" ? "text-destructive" : "text-foreground";
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className={`font-display text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "approved")
    return <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-success"><CheckCircle2 className="h-3 w-3" /> Aprovado</span>;
  if (status === "rejected")
    return <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-destructive"><XCircle className="h-3 w-3" /> Reprovado</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-600"><Clock className="h-3 w-3" /> Em análise</span>;
}
