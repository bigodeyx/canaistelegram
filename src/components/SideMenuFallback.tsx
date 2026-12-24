import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

// Native dialog is a small emergency fallback for a failed lazy-module request.
// Do not import Radix or other lazy-panel dependencies here.
export function SideMenuFallback({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { user, isAdmin, signOut } = useAuth();
  const { data: cats } = useQuery({
    queryKey: ["categories"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  const close = () => dialog.current?.close();
  const linkClass = "block rounded-lg px-3 py-3 text-sm font-medium text-foreground hover:bg-secondary";
  return (
    <dialog
      ref={dialog}
      aria-label="Menu"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[85vw] max-w-sm overflow-y-auto border-0 bg-background p-0 text-foreground shadow-lg backdrop:bg-black/80"
    >
      <div className="flex items-center justify-between border-b border-border p-4">
        <h2 className="font-display text-lg font-semibold">Menu</h2>
        <button type="button" onClick={close} className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-secondary" aria-label="Fechar menu">Fechar</button>
      </div>
      <nav className="px-2 pt-2">
        <Link to="/" onClick={close} className={linkClass}>Início</Link>
        <Link to="/grupos" search={{ sort: "top" }} onClick={close} className={linkClass}>Melhores grupos</Link>
        <Link to="/grupos" search={{ sort: "new" }} onClick={close} className={linkClass}>Atualizados</Link>
        <Link to="/grupos" search={{ sort: "popular" }} onClick={close} className={linkClass}>Populares</Link>
        <Link to="/categorias" onClick={close} className={linkClass}>Categorias</Link>
        <Link to="/sobre" onClick={close} className={linkClass}>Sobre</Link>
      </nav>
      <div className="flex flex-col gap-2 p-4">
        <Link to="/enviar" onClick={close} className="rounded-xl bg-gradient-hero px-4 py-3 text-center text-sm font-semibold text-primary-foreground">Enviar grupo</Link>
        {user ? (
          <>
            <Link to="/perfil" onClick={close} className={linkClass}>Meu perfil</Link>
            <button type="button" onClick={() => { void signOut(); close(); }} className={linkClass}>Sair</button>
          </>
        ) : <Link to="/login" onClick={close} className={linkClass}>Entrar / Cadastrar</Link>}
        {isAdmin && <Link to="/admin" onClick={close} className={linkClass}>Admin</Link>}
      </div>
      <div className="border-t border-border px-2 pb-6">
        <p className="px-3 pt-4 pb-2 text-xs font-semibold uppercase text-muted-foreground">Categorias</p>
        <ul>
          {(cats || []).map(c => (
            <li key={c.id}>
              <Link to="/categoria/$slug" params={{ slug: c.slug }} onClick={close} className={linkClass}>{c.name}</Link>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
