// Read-only, local-only PostgREST fixture for SSR smoke tests. Not a database/RLS simulator.
import http from "node:http";

const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const categories = [
  { created_at: "2025-01-01T00:00:00.000Z", id: id(1), slug: "noticias", name: "Notícias de teste", description: "Categoria de teste", is_adult: false, sort_order: 1, icon: "Newspaper" },
  { created_at: "2025-01-01T00:00:00.000Z", id: id(2), slug: "tecnologia", name: "Tecnologia de teste", description: "Categoria fictícia", is_adult: false, sort_order: 2, icon: "Cpu" },
  { created_at: "2025-01-01T00:00:00.000Z", id: id(3), slug: "vazia", name: "Categoria vazia", description: "Categoria sem comunidades", is_adult: false, sort_order: 3, icon: "Newspaper" },
];
const channels = Array.from({ length: 1052 }, (_, i) => {
  const n = i + 1;
  const slug = "fixture-grupo-" + String(n).padStart(4, "0");
  return {
    id: id(n + 100), slug, title: "Comunidade de teste " + String(n).padStart(4, "0"),
    description: "Descrição pública fictícia " + n, type: n % 2 ? "group" : "channel",
    status: n === 1051 ? "pending" : n === 1052 ? "rejected" : "approved",
    category_id: categories[n <= 12 || n > 1050 ? 0 : 1].id,
    is_adult: false, votes_up: 1100 - n, votes_down: 0, views: n,
    created_at: "2025-01-01T00:00:00.000Z", updated_at: "2026-01-01T00:00:00.000Z",
    content_updated_at: n === 1 ? "2025-06-12T00:00:00.000Z" : null,
    is_featured: n === 1, is_editorial: n === 1, featured_until: null,
    image_url: n <= 2 ? "/og-default.png" : null,
    telegram_url: "https://t.me/" + slug,
    submitter_email: "private-fixture-" + n + "@example.invalid",
    user_id: "private-owner-fixture-" + n, rejection_reason: "private-moderation-fixture-" + n,
  };
});
let mode = "normal";
let reads = { snapshot: 0, categories: 0, channels: 0, counts: 0 };
const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};
// Split only at top-level commas so nested PostgREST relationships remain intact.
const split = (s) => {
  const fields = [];
  let depth = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") depth--;
    else if (s[i] === "," && depth === 0) { fields.push(s.slice(start, i)); start = i + 1; }
  }
  if (depth !== 0) throw new Error("Unbalanced select");
  fields.push(s.slice(start));
  return fields;
};
function project(row, select) {
  if (select === "*") return { ...row };
  return Object.fromEntries(split(select).map((field) => {
    const relation = /^category:categories\((.+)\)$/.exec(field);
    if (relation) {
      const cat = categories.find((c) => c.id === row.category_id);
      return ["category", cat ? project(cat, relation[1]) : null];
    }
    if (!(field in row)) throw new Error("Unsupported projection: " + field);
    return [field, row[field]];
  }));
}
function match(row, key, query) {
  const pos = query.indexOf(".");
  const op = query.slice(0, pos), raw = query.slice(pos + 1);
  if (!(key in row)) throw new Error("Unsupported filter: " + key);
  const value = row[key];
  if (op === "eq") return String(value) === raw;
  if (op === "neq") return String(value) !== raw;
  if (op === "gt") return value !== null && String(value) > raw;
  throw new Error("Unsupported filter: " + query);
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const p = url.searchParams;
  try {
    if (url.pathname === "/fixture-reads") return send(res, 200, reads);
    if (url.pathname === "/health") return send(res, 200, { ready: true });
    if (url.pathname === "/fixture-mode" && req.method === "POST") {
      const next = p.get("mode");
      if (!["normal", "sitemap-fail", "legacy", "category-image-gap", "category-image-adult", "detail-no-related", "landing-late-match", "landing-fail"].includes(next)) throw new Error("Unknown mode");
      mode = next; reads = { snapshot: 0, categories: 0, channels: 0, counts: 0 }; return send(res, 200, { mode });
    }
    if (url.pathname === "/rest/v1/rpc/get_public_homepage_snapshot" && req.method === "POST") {
      reads.snapshot++;
      if (mode === "legacy") return send(res, 404, { code: "PGRST202", message: "Function absent" });
      const approved = channels.filter((c) => c.status === "approved");
      const safe = approved.filter((c) => !c.is_adult);
      const fields = "id,slug,title,description,type,status,votes_up,views,is_adult,is_featured,is_editorial,featured_until,image_url,category:categories(name,slug)";
      const popular = safe.slice().sort((a,b) => b.votes_up-a.votes_up || b.views-a.views || a.title.localeCompare(b.title));
      const recent = safe.slice().sort((a,b) => b.created_at.localeCompare(a.created_at) || b.votes_up-a.votes_up);
      return send(res, 200, {
        categories, featured: safe.filter(c => c.is_editorial).slice(0,6).map(c => project(c,fields)),
        popular: popular.slice(0,8).map(c => project(c,fields)),
        recent: recent.slice(0,8).map(c => project(c,fields)),
        counts: { channels: approved.filter(c => c.type === "channel").length,
          groups: approved.filter(c => c.type === "group").length, views: approved.reduce((sum,c) => sum+c.views,0) },
      });
    }
    if (url.pathname === "/rest/v1/rpc/get_approved_directory_stats" && req.method === "POST") {
      reads.counts++;
      if (mode === "legacy") return send(res, 404, { code: "PGRST202", message: "Function absent" });
      const approved = channels.filter((c) => c.status === "approved");
      return send(res, 200, [{ channels: approved.filter((c) => c.type === "channel").length,
        groups: approved.filter((c) => c.type === "group").length,
        views: approved.reduce((sum, c) => sum + c.views, 0) }]);
    }
    const source = url.pathname === "/rest/v1/channels" ? channels
      : url.pathname === "/rest/v1/categories" ? categories : null;
    if (!source || !["GET", "HEAD"].includes(req.method)) throw new Error("Unexpected request " + req.method + " " + url.pathname);
    if (source === channels) reads.channels++; else reads.categories++;
    if (p.get("slug") === "eq.fixture-db-error") return send(res, 503, { code: "XX000", message: "Synthetic database outage" });
    const select = p.get("select") ?? "*";
    if (source === channels && select.includes("content_updated_at")) {
      if (mode === "legacy") return send(res, 400, { code: "42703", message: "content_updated_at does not exist" });
      if (mode === "sitemap-fail" && p.has("id")) return send(res, 503, { code: "XX000", message: "Synthetic second-page outage" });
    }
    const detailRelation = source === channels ? split(select).find(field => /^category:categories\(.+,related:channels\(.+\)\)$/.test(field)) : undefined;
    const detailSlug = p.get("slug")?.slice(3);
    const detailKeys = ["category.related.status", "category.related.slug", "category.related.order", "category.related.limit"];
    if (detailRelation && (p.get("slug") !== "eq." + detailSlug ||
        p.get("status") !== "eq.approved" ||
        p.get("category.related.status") !== "eq.approved" ||
        p.get("category.related.slug") !== "neq." + detailSlug ||
        p.get("category.related.order") !== "votes_up.desc" ||
        p.get("category.related.limit") !== "6")) {
      throw new Error("Detail relation must filter approved siblings, exclude itself, order and cap at six");
    }
    const embedded = source === categories ? split(select).find((field) => /^channels\(.+\)$/.test(field)) : undefined;
    if (embedded && (p.get("channels.status") !== "eq.approved" ||
        p.get("channels.order") !== "votes_up.desc,views.desc,title.asc")) {
      throw new Error("Embedded channel query must preserve approved filter and ranking");
    }
    let rows = source.slice();
    for (const [key, query] of p) {
      if (["select", "order", "limit", "offset"].includes(key)) continue;
      if (embedded && ["channels.status", "channels.order"].includes(key)) continue;
      if (detailRelation && detailKeys.includes(key)) continue;
      if (key === "or") {
        const options = query.slice(1, -1).split(",");
        rows = rows.filter((row) => options.some((condition) => {
          const dot = condition.indexOf(".");
          return match(row, condition.slice(0, dot), condition.slice(dot + 1));
        }));
      } else rows = rows.filter((row) => match(row, key, query));
    }
    const order = p.get("order");
    if (order) {
      const cols = order.split(",").map((part) => part.split("."));
      rows.sort((a, b) => {
        for (const [key, direction, nulls] of cols) {
          if (a[key] === b[key]) continue;
          if (a[key] == null || b[key] == null) return (a[key] == null ? 1 : -1) * (nulls === "nullsfirst" ? -1 : 1);
          return (a[key] < b[key] ? -1 : 1) * (direction === "desc" ? -1 : 1);
        }
        return 0;
      });
    }
    const count = rows.length;
    const offset = Number(p.get("offset") ?? 0);
    const limit = Math.min(Number(p.get("limit") ?? 1000), 1000);
    const landingQuery = source === channels && order === "votes_up.desc,id.asc" &&
      select.includes("category:categories(name,slug)") && p.get("status") === "eq.approved";
    if (landingQuery && ["landing-late-match", "landing-fail"].includes(mode)) {
      const preferCount = String(req.headers.prefer ?? "").includes("count=exact");
      if (preferCount !== (offset === 0)) throw new Error("Landing must request exact count only on first page");
      if (mode === "landing-fail" && offset >= 1000) return send(res, 503, { code: "XX000", message: "Synthetic landing second-page outage" });
    }
    rows = rows.slice(offset, offset + limit);
    res.setHeader("Content-Range", rows.length ? offset + "-" + (offset + rows.length - 1) + "/" + count : "*/" + count);
    if (req.method === "HEAD") { res.writeHead(200); return res.end(); }
    const projected = rows.map((row) => {
      if (detailRelation) {
        const baseFields = split(select).filter(field => field !== detailRelation).join(",");
        const categoryFields = split(detailRelation.slice("category:categories(".length, -1));
        const relatedRelation = categoryFields.find(field => field.startsWith("related:channels("));
        const relatedFields = relatedRelation.slice("related:channels(".length, -1);
        const cat = categories.find(c => c.id === row.category_id);
        const related = mode === "detail-no-related" ? [] : channels
          .filter(c => c.category_id === row.category_id && c.status === "approved" && c.slug !== row.slug)
          .sort((a,b) => b.votes_up - a.votes_up).slice(0,6)
          .map(c => project(c, relatedFields));
        return {
          ...project(row, baseFields),
          category: cat ? { ...project(cat, categoryFields.filter(field => field !== relatedRelation).join(",")), related } : null,
        };
      }
      if (!embedded) {
        if (landingQuery && mode === "landing-late-match") {
          if (row.slug === "fixture-grupo-0001") return project({ ...row, title: "Vagas" }, select);
          if (row.slug === "fixture-grupo-1050") return project({ ...row, title: "Vagas emprego trabalho" }, select);
        }
        return project(row, select);
      }
      const parentFields = split(select).filter((field) => field !== embedded).join(",");
      const channelFields = embedded.slice("channels(".length, -1);
      return {
        ...project(mode === "category-image-adult" && row.slug === "noticias" ? { ...row, is_adult: true } : row, parentFields),
        channels: channels.filter((channel) => channel.category_id === row.id && channel.status === "approved")
          .sort((a,b) => b.votes_up-a.votes_up || b.views-a.views || a.title.localeCompare(b.title))
          .slice(0, 1000).map((channel, index) => {
            if (mode === "category-image-gap" && row.slug === "noticias") {
              if (index === 0) return project({ ...channel, image_url: null }, channelFields);
              if (index === 2) return project({ ...channel, image_url: "/og-default.png" }, channelFields);
            }
            return project(channel, channelFields);
          }),
      };
    });
    if (req.headers.accept === "application/vnd.pgrst.object+json") {
      if (projected.length !== 1) return send(res, 406, { code: "PGRST116", message: "Expected one row" });
      return send(res, 200, projected[0]);
    }
    return send(res, 200, projected);
  } catch (error) {
    console.error(error.message);
    send(res, 400, { code: "FIXTURE_UNSUPPORTED", message: error.message });
  }
});
server.listen(54321, "127.0.0.1");
