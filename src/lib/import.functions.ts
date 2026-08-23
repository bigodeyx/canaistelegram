import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({
  links: z.array(z.string().trim().min(1)).min(1).max(100),
  fallbackCategoryId: z.string().uuid().nullable().optional(),
  dryRun: z.boolean().optional(),
});

export type ImportResult = {
  input: string;
  status: "imported" | "preview" | "duplicate" | "invalid" | "unreachable" | "error";
  title?: string;
  slug?: string;
  categoryName?: string;
  type?: "channel" | "group";
  isAdult?: boolean;
  members?: number | null;
  image?: string | null;
  message?: string;
};

export const importTelegramLinks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data, context }): Promise<{ results: ImportResult[] }> => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError) throw new Error(roleError.message);
    if (!isAdmin) throw new Error("Acesso restrito a administradores.");

    const {
      fetchTelegramPreview,
      extractTarget,
      guessCategory,
      guessIsAdult,
      slugify,
      buildDescription,
    } = await import("./import.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: categories, error: catError } = await supabaseAdmin
      .from("categories")
      .select("id, slug, name, is_adult")
      .order("sort_order");
    if (catError) throw new Error(catError.message);
    const cats = categories ?? [];
    if (cats.length === 0) throw new Error("Nenhuma categoria cadastrada.");

    const fallback =
      cats.find((c) => c.id === data.fallbackCategoryId) ?? cats[0];

    // de-duplicate the pasted list itself
    const seen = new Set<string>();
    const entries = data.links
      .map((raw) => ({ raw, target: extractTarget(raw) }))
      .filter((e) => {
        if (!e.target) return true;
        const key = e.target.id.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

    const results: ImportResult[] = [];
    const batchSize = 6;

    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      const settled = await Promise.all(
        batch.map(async (entry): Promise<ImportResult> => {
          if (!entry.target) {
            return { input: entry.raw, status: "invalid", message: "Link inválido" };
          }
          try {
            const url = entry.target.url;

            const { data: existing } = await supabaseAdmin
              .from("channels")
              .select("id, title")
              .ilike("telegram_url", `%${entry.target.kind === "invite" ? "+" : "/"}${entry.target.id}`)
              .maybeSingle();
            if (existing) {
              return { input: entry.raw, status: "duplicate", title: existing.title, message: "Já cadastrado" };
            }

            const preview = await fetchTelegramPreview(url);
            if (!preview) {
              return { input: entry.raw, status: "unreachable", message: "Não foi possível ler o link" };
            }

            const text = `${preview.title} ${preview.description}`;
            const guessed = guessCategory(text, cats);
            const category = guessed ?? fallback;
            const isAdult = category.is_adult || guessIsAdult(text);
            const description = buildDescription(preview, category.name);
            const slug = `${slugify(preview.title)}-${Math.random().toString(36).slice(2, 6)}`;

            if (data.dryRun) {
              return {
                input: entry.raw,
                status: "preview",
                title: preview.title,
                slug,
                categoryName: category.name,
                type: preview.type,
                isAdult,
                members: preview.members,
                image: preview.image,
              };
            }

            const { error: insertError } = await supabaseAdmin.from("channels").insert({
              slug,
              title: preview.title,
              description,
              telegram_url: url,
              type: preview.type,
              category_id: category.id,
              image_url: preview.image,
              is_adult: isAdult,
              status: "approved",
            });
            if (insertError) {
              return { input: entry.raw, status: "error", message: insertError.message };
            }

            return {
              input: entry.raw,
              status: "imported",
              title: preview.title,
              slug,
              categoryName: category.name,
              type: preview.type,
              isAdult,
              members: preview.members,
              image: preview.image,
            };
          } catch (err) {
            return {
              input: entry.raw,
              status: "error",
              message: err instanceof Error ? err.message : "Falha inesperada",
            };
          }
        }),
      );
      results.push(...settled);
    }

    return { results };
  });
