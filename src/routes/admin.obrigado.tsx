import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { thankYouSchema, THANK_YOU_DEFAULTS, type ThankYouSettings } from "@/lib/thank-you";

export const Route = createFileRoute("/admin/obrigado")({
  head: () => ({ meta: [{ title: "Página de obrigado — Admin" }, { name: "robots", content: "noindex" }] }),
  component: AdminThankYou,
});

function AdminThankYou() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["thank-you-page"],
    queryFn: async () => {
      const { data, error } = await supabase.from("thank_you_page").select("*").eq("id", 1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [form, setForm] = useState<ThankYouSettings>(THANK_YOU_DEFAULTS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm({ title: data.title, message: data.message, button_label: data.button_label, button_url: data.button_url });
  }, [data]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const parsed = thankYouSchema.safeParse(form);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setSaving(true);
    const { error } = await supabase
      .from("thank_you_page")
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq("id", 1);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Página de obrigado atualizada");
    qc.invalidateQueries({ queryKey: ["thank-you-page"] });
  }

  if (isLoading) return <div className="p-10 text-center text-muted-foreground">Carregando...</div>;

  const set = (k: keyof ThankYouSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={save} className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">Página de obrigado</h2>
          <p className="text-sm text-muted-foreground">Edite o texto e o link do botão que leva o comprador ao produto.</p>
        </div>
        <a href="/obrigado?preview=1" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary">
          Ver página <ExternalLink className="h-4 w-4" />
        </a>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ty-title">Título</Label>
        <Input id="ty-title" value={form.title} onChange={set("title")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ty-message">Mensagem</Label>
        <Textarea id="ty-message" rows={4} value={form.message} onChange={set("message")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ty-label">Texto do botão</Label>
        <Input id="ty-label" value={form.button_label} onChange={set("button_label")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ty-url">Link do botão (para onde a pessoa vai)</Label>
        <Input id="ty-url" placeholder="https://t.me/seubot" value={form.button_url} onChange={set("button_url")} />
        <p className="text-xs text-muted-foreground">Deixe vazio para mostrar só o botão "Voltar ao início".</p>
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
    </form>
  );
}
