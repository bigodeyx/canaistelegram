import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const httpUrl = z.string().trim().max(2000, "O link é muito longo").url("Informe uma URL completa válida").regex(/^https?:\/\/\S+$/i, "Use um link com https:// ou http://");
const editSchema = z.object({
  title: z.string().trim().min(3, "Título muito curto").max(100, "Título muito longo"),
  description: z.string().trim().min(20, "Descrição muito curta").max(1000, "Descrição muito longa"),
  telegram_url: httpUrl,
  category_id: z.string().uuid("Selecione uma categoria"),
  type: z.enum(["channel", "group"]),
  image_url: z.union([httpUrl, z.literal("")]),
  is_adult: z.boolean(),
});

export type EditableAdminChannel = {
  id: string;
  title: string;
  description: string;
  telegram_url: string;
  category_id: string;
  type: string;
  image_url: string | null;
  is_adult: boolean;
};

export function AdminChannelEditor({ channel, onClose }: { channel: EditableAdminChannel; onClose: () => void }) {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: channel.title,
    description: channel.description,
    telegram_url: channel.telegram_url,
    category_id: channel.category_id,
    type: channel.type === "group" ? "group" as const : "channel" as const,
    image_url: channel.image_url ?? "",
    is_adult: channel.is_adult,
  });
  const { data: categories = [], isLoading, isError } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const parsed = editSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Confira os campos");
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase.from("channels")
        .update({ ...parsed.data, image_url: parsed.data.image_url || null })
        .eq("id", channel.id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("Não foi possível salvar este grupo");
      await qc.invalidateQueries();
      toast.success("Alterações salvas");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-xl" onEscapeKeyDown={(event) => { if (saving) event.preventDefault(); }} onInteractOutside={(event) => { if (saving) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle>Editar grupo ou canal</DialogTitle>
          <DialogDescription className="break-words">{channel.title}</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <fieldset disabled={saving} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="admin-edit-title">Título</Label><Input id="admin-edit-title" required maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="admin-edit-description">Descrição</Label><Textarea id="admin-edit-description" required rows={5} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="admin-edit-url">Link do Telegram</Label><Input id="admin-edit-url" required type="url" maxLength={2000} value={form.telegram_url} onChange={(e) => setForm({ ...form, telegram_url: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="admin-edit-category">Categoria</Label>
                <Select value={form.category_id} disabled={saving || isLoading || isError} onValueChange={(category_id) => setForm({ ...form, category_id })}>
                  <SelectTrigger id="admin-edit-category"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent>
                </Select>
                {isError && <p className="text-sm text-destructive">Não foi possível carregar as categorias.</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-edit-type">Tipo</Label>
                <Select value={form.type} disabled={saving} onValueChange={(type) => { if (type === "group" || type === "channel") setForm({ ...form, type }); }}>
                  <SelectTrigger id="admin-edit-type"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="group">Grupo</SelectItem><SelectItem value="channel">Canal</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2"><Label htmlFor="admin-edit-image">Link da imagem (opcional)</Label><Input id="admin-edit-image" type="url" maxLength={2000} value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
            <div className="flex items-center gap-2"><Checkbox id="admin-edit-adult" checked={form.is_adult} disabled={saving} onCheckedChange={(checked) => setForm({ ...form, is_adult: checked === true })} /><Label htmlFor="admin-edit-adult">Conteúdo adulto (+18)</Label></div>
          </fieldset>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />}{saving ? "Salvando..." : "Salvar alterações"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}