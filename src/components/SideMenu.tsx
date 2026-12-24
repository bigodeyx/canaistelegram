import { useRef, useState, type ComponentType } from "react";
import { MoreVertical } from "lucide-react";

const triggerClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:text-foreground";

// The public header renders immediately, but the dialog, its focus-management
// dependencies and menu queries need not be downloaded until the first click.
export function SideMenu() {
  const [Panel, setPanel] = useState<ComponentType | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const loading = useRef(false);

  async function openMenu() {
    if (loading.current) return;
    loading.current = true;
    setStatus("loading");
    try {
      const module = await import("./SideMenuPanel");
      setPanel(() => module.SideMenuPanel);
    } catch {
      setStatus("error");
    } finally {
      loading.current = false;
    }
  }

  if (Panel) return <Panel />;

  const label = status === "loading" ? "Carregando menu" :
    status === "error" ? "Não foi possível abrir o menu. Tentar novamente" : "Abrir menu";

  return (
    <button
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={false}
      aria-busy={status === "loading"}
      title={label}
      className={triggerClass}
      onClick={openMenu}
    >
      <MoreVertical className="h-4 w-4" />
    </button>
  );
}
