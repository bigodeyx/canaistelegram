import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Check, X, Trash2, RotateCcw } from "lucide-react";

export const Route = createFileRoute("/admin/historico")({
  component: HistoryPage,
});

const ICONS: Record<string, any> = {
  approved: { icon: Check, color: "text-green-600 bg-green-600/10", label: "Aprovado" },
  rejected: { icon: X, color: "text-amber-600 bg-amber-600/10", label: "Reprovado" },
  deleted: { icon: Trash2, color: "text-destructive bg-destructive/10", label: "Excluído" },
  reviewed: { icon: Check, color: "text-green-600 bg-green-600/10", label: "Revisado e mantido" },
  editorial_on: { icon: Check, color: "text-primary bg-primary/10", label: "Destaque editorial ligado" },
  editorial_off: { icon: X, color: "text-muted-foreground bg-muted", label: "Destaque editorial desligado" },
  reverted: { icon: RotateCcw, color: "text-muted-foreground bg-muted", label: "Revertido" },
};

function HistoryPage() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["moderation-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("moderation_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) return <div className="p-10 text-center text-muted-foreground">Carregando...</div>;
  if (data.length === 0) return <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">Nenhuma ação registrada ainda.</div>;

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-4 py-2 text-left">Ação</th>
            <th className="px-4 py-2 text-left">Canal</th>
            <th className="px-4 py-2 text-left">Moderador</th>
            <th className="px-4 py-2 text-left">Motivo</th>
            <th className="px-4 py-2 text-left">Data</th>
          </tr>
        </thead>
        <tbody>
          {data.map((log: any) => {
            const cfg = ICONS[log.action] ?? ICONS.reverted;
            const Icon = cfg.icon;
            return (
              <tr key={log.id} className="border-t border-border">
                <td className="px-4 py-2">
                  <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${cfg.color}`}>
                    <Icon className="h-3 w-3" /> {cfg.label}
                  </span>
                </td>
                <td className="px-4 py-2 font-medium">{log.channel_title}</td>
                <td className="px-4 py-2 text-muted-foreground">{log.moderator_name ?? "—"}</td>
                <td className="px-4 py-2 text-muted-foreground">{log.reason ?? "—"}</td>
                <td className="px-4 py-2 text-muted-foreground">{new Date(log.created_at).toLocaleString("pt-BR")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
