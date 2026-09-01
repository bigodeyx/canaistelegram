ALTER TABLE public.channels ADD COLUMN IF NOT EXISTS featured_until timestamptz;

CREATE TABLE public.boosts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_cents integer NOT NULL,
  days integer NOT NULL DEFAULT 7,
  status text NOT NULL DEFAULT 'pending',
  transaction_hash text,
  pix_code text,
  pix_qr_code text,
  expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX boosts_user_idx ON public.boosts(user_id);
CREATE INDEX boosts_channel_idx ON public.boosts(channel_id);
CREATE UNIQUE INDEX boosts_transaction_hash_idx ON public.boosts(transaction_hash) WHERE transaction_hash IS NOT NULL;

GRANT SELECT ON public.boosts TO authenticated;
GRANT ALL ON public.boosts TO service_role;

ALTER TABLE public.boosts ENABLE ROW LEVEL SECURITY;

CREATE POLICY boosts_owner_read ON public.boosts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY boosts_admin_read ON public.boosts
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER boosts_set_updated_at
  BEFORE UPDATE ON public.boosts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();