CREATE FUNCTION public.get_public_directory_counts()
RETURNS TABLE (channels bigint, groups bigint, views bigint)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
AS $$
  SELECT count(*) FILTER (WHERE type = 'channel'),
         count(*) FILTER (WHERE type = 'group'),
         coalesce(sum(views), 0)::bigint
  FROM public.channels
  WHERE status = 'approved';
$$;
REVOKE ALL ON FUNCTION public.get_public_directory_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_directory_counts() TO anon, authenticated;
COMMENT ON FUNCTION public.get_public_directory_counts() IS 'Homepage approved directory totals, respecting caller row-level access.';