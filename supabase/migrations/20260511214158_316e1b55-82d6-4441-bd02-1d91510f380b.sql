
ALTER TABLE public.channels ADD COLUMN IF NOT EXISTS user_id uuid;

CREATE INDEX IF NOT EXISTS idx_channels_user_id ON public.channels(user_id);

CREATE POLICY "channels_owner_read"
ON public.channels
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
