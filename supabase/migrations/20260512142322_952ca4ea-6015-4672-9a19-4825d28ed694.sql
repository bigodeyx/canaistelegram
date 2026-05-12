
CREATE OR REPLACE FUNCTION public.increment_channel_views(_slug text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.channels SET views = views + 1
  WHERE slug = _slug AND status = 'approved';
$$;

CREATE OR REPLACE FUNCTION public.vote_channel(_slug text, _up boolean)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.channels
  SET votes_up = votes_up + CASE WHEN _up THEN 1 ELSE 0 END,
      votes_down = votes_down + CASE WHEN _up THEN 0 ELSE 1 END
  WHERE slug = _slug AND status = 'approved';
$$;

GRANT EXECUTE ON FUNCTION public.increment_channel_views(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.vote_channel(text, boolean) TO anon, authenticated;
