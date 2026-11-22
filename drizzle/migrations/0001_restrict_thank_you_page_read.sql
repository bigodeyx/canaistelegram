DROP POLICY IF EXISTS thank_you_public_read ON public.thank_you_page;
CREATE POLICY thank_you_admin_read ON public.thank_you_page FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
REVOKE SELECT ON public.thank_you_page FROM anon;

CREATE OR REPLACE FUNCTION public.get_thank_you_page()
RETURNS TABLE(title text, message text, button_label text, button_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT t.title, t.message, t.button_label, t.button_url FROM public.thank_you_page t WHERE t.id = 1
$$;
REVOKE ALL ON FUNCTION public.get_thank_you_page() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_thank_you_page() TO anon, authenticated;