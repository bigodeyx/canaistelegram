import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Check, X, Trash2, ExternalLink, Clock, CheckCircle2, XCircle } from "lucide-react";

export const Route = createFileRoute("/admin/")({
  component: AdminModeration,
});

type Status = "pending" | "approved" | "rejected";

function AdminModeration() {
  const [tab, setTab] = useState<Status>("pending");
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: channels = [], isLoading } = useQuery({
    queryKey: ["admin-channels", tab],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select("*, categories(name)")
        .eq("status", tab)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function logAction(channel: any, action: string, reason?: string) {
    let modName = user?.email ?? "admin";
    const { data: prof } = await supabase.from("profiles").select("display_name").eq("user_id", user!.id).maybeSingle();
    if (prof?.display_name) modName = prof.display_name;
    await supabase.from("moderation_logs").insert({
      channel_id: channel.id,
      channel_title: channel.title,
      action,
      reason: reason || null,
      moderator_id: user!.id,
      moderator_name: modName,
    });
  }

  async function setStatus(channel: any, status: Status, reason?: string) {
    const { error } = await supabase.from("channels").update({ status }).eq("id", channel.id);
    if (error) return toast.error(error.message);
    await logAction(channel, status === "approved" ? "approved" : "rejected", reason);
    toast.success(status === "approved" ? "Canal aprovado" : "Canal reprovado");
    qc.invalidateQueries({ queryKey: ["admin-channels"] });
  }

  async function removeChannel(channel: any) {
    if (!confirm(`Excluir definitivamente "${channel.title}"?`)) return;
    await logAction(channel, "deleted");
    const { error } = await supabase.from("channels").delete().eq("id", channel.id);
    if (error) return toast.error(error.message);
    toast.success("Canal excluído");
    qc.invalidateQueries({ queryKey: ["admin-channels"] });
  }

  const tabs: { value: Status; label: string; icon: any }[] = [
    { value: "pending", label: "Pendentes", icon: Clock },
    { value: "approved", label: "Aprovados", icon: CheckCircle2 },
    { value: "rejected", label: "Reprovados", icon: XCircle },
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

      {isLoading ? (
        <div className="rounded-xl border border-border p-10 text-center text-muted-foreground">Carregando...</div>
      ) : channels.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">Nenhum canal nesta categoria.</div>
      ) : (
        <div className="space-y-3">
          {channels.map((c: any) => (
            <div key={c.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{c.title}</h3>
                    {c.is_adult && <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-destructive">+18</span>}
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">{c.type}</span>
                    {c.categories?.name && <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{c.categories.name}</span>}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <a href={c.telegram_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                      <ExternalLink className="h-3 w-3" /> {c.telegram_url}
                    </a>
                    {c.submitter_email && <span>por {c.submitter_email}</span>}
                    <span>{new Date(c.created_at).toLocaleString("pt-BR")}</span>
                  </div>
                </div>
                <div className="flex flex-shrink-0 items-center gap-2">
                  {tab !== "approved" && (
                    <button onClick={() => setStatus(c, "approved")} className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700">
                      <Check className="h-3.5 w-3.5" /> Aprovar
                    </button>
                  )}
                  {tab !== "rejected" && (
                    <button onClick={() => { const r = prompt("Motivo da reprovação (opcional):") ?? undefined; setStatus(c, "rejected", r); }} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
                      <X className="h-3.5 w-3.5" /> Reprovar
                    </button>
                  )}
                  <button onClick={() => removeChannel(c)} className="inline-flex items-center gap-1 rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-destructive-foreground hover:opacity-90">
                    <Trash2 className="h-3.5 w-3.5" /> Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
