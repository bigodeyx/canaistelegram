CREATE POLICY channels_owner_update ON public.channels
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id AND status = 'pending');

CREATE POLICY channels_owner_delete ON public.channels
FOR DELETE TO authenticated
USING (auth.uid() = user_id);