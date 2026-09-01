REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

REVOKE EXECUTE ON FUNCTION public.increment_channel_views(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_channel_views(text) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.vote_channel(text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.vote_channel(text, boolean) TO anon, authenticated, service_role;