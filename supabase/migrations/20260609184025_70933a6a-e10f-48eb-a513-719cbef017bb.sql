
CREATE TABLE public.group_chats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('cabinet','foreign','mixed')) DEFAULT 'cabinet',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.group_chats TO authenticated;
GRANT ALL ON public.group_chats TO service_role;
ALTER TABLE public.group_chats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners manage their group chats" ON public.group_chats
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.group_chat_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_chat_id UUID NOT NULL REFERENCES public.group_chats(id) ON DELETE CASCADE,
  member_kind TEXT NOT NULL CHECK (member_kind IN ('cabinet','world')),
  member_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (group_chat_id, member_kind, member_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.group_chat_members TO authenticated;
GRANT ALL ON public.group_chat_members TO service_role;
ALTER TABLE public.group_chat_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners manage their group chat members" ON public.group_chat_members
  FOR ALL USING (EXISTS (SELECT 1 FROM public.group_chats g WHERE g.id = group_chat_id AND g.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.group_chats g WHERE g.id = group_chat_id AND g.user_id = auth.uid()));

CREATE INDEX idx_group_chat_members_gc ON public.group_chat_members(group_chat_id);
CREATE INDEX idx_group_chats_campaign ON public.group_chats(campaign_id);
