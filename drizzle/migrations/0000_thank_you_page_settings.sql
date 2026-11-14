CREATE TABLE public.thank_you_page (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  title text NOT NULL DEFAULT 'Obrigado pela sua compra!',
  message text NOT NULL DEFAULT 'Seu pagamento foi confirmado. Clique no botão abaixo para acessar o seu produto.',
  button_label text NOT NULL DEFAULT 'Acessar meu produto',
  button_url text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.thank_you_page TO anon, authenticated;
GRANT UPDATE ON public.thank_you_page TO authenticated;
GRANT ALL ON public.thank_you_page TO service_role;
ALTER TABLE public.thank_you_page ENABLE ROW LEVEL SECURITY;
CREATE POLICY "thank_you_public_read" ON public.thank_you_page FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "thank_you_admin_update" ON public.thank_you_page FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.thank_you_page (id) VALUES (1) ON CONFLICT DO NOTHING;