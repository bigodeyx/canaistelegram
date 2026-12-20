-- Additive, read-only aggregate. Counts match the existing homepage, including
-- approved adult entries. SECURITY INVOKER keeps the caller's existing RLS.
CREATE FUNCTION public.get_approved_directory_stats()
RETURNS TABLE ("channels" bigint, "groups" bigint, "views" bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT count(*) FILTER (WHERE c.type = 'channel'),
         count(*) FILTER (WHERE c.type = 'group'),
         coalesce(sum(c.views), 0)
  FROM public.channels AS c
  WHERE c.status = 'approved'
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.get_approved_directory_stats() FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.get_approved_directory_stats() TO anon, authenticated, service_role;
