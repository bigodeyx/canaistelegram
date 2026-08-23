import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { importTelegramLinks, type ImportResult } from "@/lib/import.functions";
import { toast } from "sonner";
import { Upload, Eye, CheckCircle2, AlertTriangle, XCircle, Copy, Loader2 } from "lucide-react";

export const Route = createFileRoute("/admin/importar")({
  head: () => ({ meta: [{ title: "Importar canais em massa — Admin" }, { name: "robots", content: "noindex" }] }),
  component: ImportPage,
});

const STATUS_STYLE: Record<ImportResult["status"], { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
  imported: { label: "Importado", cls: "text-emerald-500", Icon: CheckCircle2 },
  preview: { label: "Pronto", cls: "text-sky-500", Icon: Eye },
  duplicate: { label: "Duplicado", cls: "text-amber-500", Icon: Copy },
  invalid: { label: "Inválido", cls: "text-muted-foreground", Icon: AlertTriangle },
  unreachable: { label: "Sem resposta", cls: "text-muted-foreground", Icon: AlertTriangle },
  error: { label: "Erro", cls: "text-destructive", Icon: XCircle },
};

function ImportPage() {
  const qc = useQueryClient();
  const runImport = useServerFn(importTelegramLinks);
  const [text, setText] = useState("");
  const [fallbackCategoryId, setFallbackCategoryId] = useState("");
  const [results, setResults] = useState<ImportResult[]>([]);
  const [busy, setBusy] = useState<"preview" | "import" | null>(null);

  const { data: cats = [] } = useQuery({
    queryKey: ["categories-import"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, name").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const links = text
    .split(/[\s,;]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  async function run(dryRun: boolean) {
    if (links.length === 0) return toast.error("Cole pelo menos um link do Telegram");
    if (links.length > 100) return toast.error("Máximo de 100 links por vez");
    setBusy(dryRun ? "preview" : "import");
    setResults([]);
    try {
      const res = await runImport({
        data: { links, fallbackCategoryId: fallbackCategoryId || null, dryRun },
      });
      setResults(res.results);
      const ok = res.results.filter((r) => r.status === (dryRun ? "preview" : "imported")).length;
      if (dryRun) toast.success(`${ok} link(s) prontos para importar`);
      else {
        toast.success(`${ok} canal(is) importado(s) e publicado(s)`);
        qc.invalidateQueries({ queryKey: ["admin-channels"] });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha na importação");
    } finally {
      setBusy(null);
    }
  }

  const counts = results.reduce<Record<string, number>>((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Upload className="h-5 w-5 text-primary" /> Importação em massa
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cole os links (t.me/…, telegram.me/… ou @usuario), um por linha. Título, descrição e imagem são buscados
          automaticamente e a categoria é deduzida por palavras-chave. Os canais entram já aprovados.
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          spellCheck={false}
          placeholder={"https://t.me/canal1\nhttps://t.me/grupo2\n@canal3"}
          className="mt-4 w-full rounded-lg border border-border bg-background p-3 font-mono text-xs outline-none focus:border-primary"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="text-sm text-muted-foreground">Categoria de reserva</label>
          <select
            value={fallbackCategoryId}
            onChange={(e) => setFallbackCategoryId(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="">Automática (primeira categoria)</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <span className="text-xs text-muted-foreground">{links.length} link(s) detectado(s)</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => run(true)}
            disabled={busy !== null}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary disabled:opacity-50"
          >
            {busy === "preview" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Pré-visualizar
          </button>
          <button
            onClick={() => run(false)}
            disabled={busy !== null}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {busy === "import" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Importar e publicar
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <div className="rounded-xl border border-border bg-card">
          <div className="flex flex-wrap gap-3 border-b border-border px-5 py-3 text-xs text-muted-foreground">
            {Object.entries(counts).map(([status, n]) => (
              <span key={status} className={STATUS_STYLE[status as ImportResult["status"]]?.cls}>
                {STATUS_STYLE[status as ImportResult["status"]]?.label ?? status}: {n}
              </span>
            ))}
          </div>
          <ul className="divide-y divide-border">
            {results.map((r, i) => {
              const style = STATUS_STYLE[r.status];
              return (
                <li key={`${r.input}-${i}`} className="flex items-start gap-3 px-5 py-3">
                  {r.image ? (
                    <img src={r.image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="h-10 w-10 shrink-0 rounded-full bg-muted" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.title ?? r.input}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.input}
                      {r.categoryName && ` • ${r.categoryName}`}
                      {r.type && ` • ${r.type === "group" ? "grupo" : "canal"}`}
                      {r.isAdult && " • +18"}
                      {r.members ? ` • ${r.members.toLocaleString("pt-BR")}` : ""}
                      {r.message && ` • ${r.message}`}
                    </p>
                  </div>
                  <span className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${style.cls}`}>
                    <style.Icon className="h-4 w-4" /> {style.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
