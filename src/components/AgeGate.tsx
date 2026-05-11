import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Flame, ShieldAlert } from "lucide-react";

const KEY = "tgbr-age-confirmed";

export function AgeGate() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem(KEY)) setOpen(true);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-3xl border border-adult/30 bg-card p-8 text-center shadow-glow">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-adult text-adult-foreground">
          <Flame className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold">Conteúdo +18</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Esta seção contém canais e grupos com material adulto destinado exclusivamente a maiores de 18 anos. Confirme sua idade para continuar.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            onClick={() => { localStorage.setItem(KEY, "1"); setOpen(false); }}
            className="w-full rounded-xl bg-adult px-4 py-3 text-sm font-semibold text-adult-foreground transition hover:opacity-90"
          >
            Sou maior de 18 anos — entrar
          </button>
          <Link
            to="/"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-border px-4 py-3 text-sm font-medium text-muted-foreground transition hover:text-foreground"
          >
            <ShieldAlert className="h-4 w-4" /> Sou menor — voltar
          </Link>
        </div>
      </div>
    </div>
  );
}
