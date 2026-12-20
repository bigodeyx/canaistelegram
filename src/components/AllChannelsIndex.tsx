import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Send, ChevronLeft, ChevronRight } from "lucide-react";

export const PAGE_SIZE = 100;
export const ALL_BASE = "https://telegruposbrasil.com/todos-os-canais";

export type IndexRow = {
  slug: string;
  title: string;
  type: string;
  is_adult: boolean;
  category: { name: string; slug: string } | null;
};

export async function loadIndexPage(page: number) {
  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await supabase
    .from("channels")
    .select("slug,title,type,is_adult,category:categories(name,slug)", { count: "exact" })
    .eq("status", "approved")
    .order("title", { ascending: true })
    .range(from, from + PAGE_SIZE - 1);
  // A failed read must answer 5xx, not look like an empty (missing) page.
  // PGRST103 only means the page is past the last row, which is an empty page.
  if (error && error.code !== "PGRST103") throw error;

  const rows = (data ?? []) as unknown as IndexRow[];
  const totalPages = Math.max(1, Math.ceil((count ?? rows.length) / PAGE_SIZE));
  return { rows, total: count ?? rows.length, totalPages, page };
}

export function pageUrl(page: number) {
  return page <= 1 ? ALL_BASE : `${ALL_BASE}/pagina/${page}`;
}

export function AllChannelsIndex({
  rows,
  total,
  totalPages,
  page,
}: {
  rows: IndexRow[];
  total: number;
  totalPages: number;
  page: number;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <header>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          Todos os canais e grupos do Telegram{page > 1 ? ` — página ${page}` : ""}
        </h1>
        <p className="mt-3 max-w-3xl text-muted-foreground">
          Índice completo com {total.toLocaleString("pt-BR")} canais e grupos do Telegram aprovados
          no diretório, em ordem alfabética. Abra qualquer item para ver a descrição, a categoria e o
          link oficial de convite.
        </p>
      </header>

      <ul className="mt-8 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((c) => (
          <li key={c.slug}>
            <Link
              to="/canal/$slug"
              params={{ slug: c.slug }}
              className="group flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 text-sm hover:border-border hover:bg-secondary/40"
            >
              <Send className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
              <span className="truncate font-medium">{c.title}</span>
              {c.category && (
                <span className="ml-auto shrink-0 truncate text-xs text-muted-foreground">
                  {c.category.name}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      <nav className="mt-10 flex flex-wrap items-center gap-2" aria-label="Paginação">
        {page > 1 &&
          (page - 1 === 1 ? (
            <Link
              to="/todos-os-canais"
              className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:border-primary/50"
            >
              <ChevronLeft className="h-4 w-4" /> Anterior
            </Link>
          ) : (
            <Link
              to="/todos-os-canais/pagina/$page"
              params={{ page: String(page - 1) }}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:border-primary/50"
            >
              <ChevronLeft className="h-4 w-4" /> Anterior
            </Link>
          ))}

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) =>
          p === 1 ? (
            <Link
              key={p}
              to="/todos-os-canais"
              className={`rounded-lg border px-3 py-1.5 text-sm ${p === page ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/50"}`}
            >
              {p}
            </Link>
          ) : (
            <Link
              key={p}
              to="/todos-os-canais/pagina/$page"
              params={{ page: String(p) }}
              className={`rounded-lg border px-3 py-1.5 text-sm ${p === page ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/50"}`}
            >
              {p}
            </Link>
          ),
        )}

        {page < totalPages && (
          <Link
            to="/todos-os-canais/pagina/$page"
            params={{ page: String(page + 1) }}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:border-primary/50"
          >
            Próxima <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </nav>
    </div>
  );
}
