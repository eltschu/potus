GRANT INSERT, UPDATE ON public.campaign_memory TO authenticated;

CREATE POLICY "Owners insert memory"
ON public.campaign_memory
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.campaigns c
    WHERE c.id = campaign_memory.campaign_id
      AND c.user_id = auth.uid()
  )
);

CREATE POLICY "Owners update memory"
ON public.campaign_memory
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.campaigns c
    WHERE c.id = campaign_memory.campaign_id
      AND c.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.campaigns c
    WHERE c.id = campaign_memory.campaign_id
      AND c.user_id = auth.uid()
  )
);