import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "search_groups",
  title: "Search groups and channels",
  description: "Search approved, non-adult Telegram groups and channels in the directory by text and optional type.",
  inputSchema: {
    query: z.string().max(100).optional().describe("Text to match in the title (optional)."),
    type: z.enum(["group", "channel"]).optional().describe("Only groups or only channels."),
    limit: z.number().int().min(1).max(50).optional().describe("Max results (default 20)."),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async ({ query, type, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    let q = supabase
      .from("channels")
      .select("title, slug, type, description, votes_up, views")
      .eq("status", "approved")
      .eq("is_adult", false)
      .order("votes_up", { ascending: false })
      .limit(limit ?? 20);
    if (type) q = q.eq("type", type);
    if (query?.trim()) q = q.ilike("title", `%${query.trim().replace(/[%_]/g, "")}%`);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const rows = (data ?? []).map((r) => ({
      title: r.title, type: r.type, description: r.description.slice(0, 200),
      votes_up: r.votes_up, views: r.views, url: `https://telegruposbrasil.com/canal/${r.slug}`,
    }));
    return { content: [{ type: "text", text: JSON.stringify(rows) }], structuredContent: { rows } };
  },
});
