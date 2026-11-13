import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_channels",
  title: "List my submissions",
  description: "List the groups and channels the signed-in user submitted, with moderation status.",
  inputSchema: {},
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("channels")
      .select("title, slug, type, status, featured_until, created_at")
      .eq("user_id", ctx.getUserId()!)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const rows = (data ?? []).map((r) => ({
      title: r.title, type: r.type, status: r.status,
      featured_until: r.featured_until, created_at: r.created_at,
      url: `https://telegruposbrasil.com/canal/${r.slug}`,
    }));
    return { content: [{ type: "text", text: JSON.stringify(rows) }], structuredContent: { rows } };
  },
});
