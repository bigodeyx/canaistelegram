
DROP POLICY IF EXISTS "channels_public_insert" ON public.channels;

CREATE POLICY "channels_authenticated_insert"
ON public.channels
FOR INSERT
TO authenticated
WITH CHECK (status = 'pending' AND user_id = auth.uid());
