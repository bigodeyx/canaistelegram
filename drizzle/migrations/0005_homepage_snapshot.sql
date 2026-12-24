-- Single read-only round trip for the public homepage, without shared HTML/data cache.
-- Explicit card projection; no invite, owner, payment or moderation fields.
CREATE FUNCTION public.get_public_homepage_snapshot()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH cards AS (
    SELECT c.id,c.slug,c.title,c.description,c.type,c.status,c.votes_up,c.views,
           c.is_adult,c.is_featured,c.is_editorial,c.featured_until,c.image_url,
           c.created_at,
           CASE WHEN k.id IS NULL THEN NULL ELSE jsonb_build_object('name',k.name,'slug',k.slug) END AS category
    FROM public.channels c
    LEFT JOIN public.categories k ON k.id=c.category_id
    WHERE c.status='approved' AND c.is_adult=false
  )
  SELECT jsonb_build_object(
    'categories', (SELECT coalesce(jsonb_agg(to_jsonb(k) ORDER BY k.sort_order,k.id),'[]'::jsonb)
       FROM (SELECT id,slug,name,description,icon,is_adult,sort_order,created_at FROM public.categories) k),
    'featured', (SELECT coalesce(jsonb_agg(to_jsonb(f)-'created_at' ORDER BY f.featured_until DESC NULLS LAST,f.votes_up DESC,f.id),'[]'::jsonb)
       FROM (SELECT * FROM cards WHERE is_editorial OR featured_until>now()
             ORDER BY featured_until DESC NULLS LAST,votes_up DESC,id LIMIT 6) f),
    'popular', (SELECT coalesce(jsonb_agg(to_jsonb(p)-'created_at' ORDER BY p.votes_up DESC,p.views DESC,p.title,p.id),'[]'::jsonb)
       FROM (SELECT * FROM cards ORDER BY votes_up DESC,views DESC,title,id LIMIT 8) p),
    'recent', (SELECT coalesce(jsonb_agg(to_jsonb(r)-'created_at' ORDER BY r.created_at DESC,r.votes_up DESC,r.id),'[]'::jsonb)
       FROM (SELECT * FROM cards ORDER BY created_at DESC,votes_up DESC,id LIMIT 8) r),
    'counts', (SELECT to_jsonb(s) FROM public.get_approved_directory_stats() s)
  )
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.get_public_homepage_snapshot() FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.get_public_homepage_snapshot() TO anon, authenticated, service_role;
