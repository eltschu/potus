CREATE OR REPLACE FUNCTION public.mirror_inbox_to_chat()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_content text := coalesce(nullif(trim(NEW.subject), ''), 'Message') || E'\n\n' || NEW.body;
BEGIN
  IF NEW.sender_kind = 'cabinet' AND EXISTS (SELECT 1 FROM public.cabinet_members WHERE id = NEW.sender_id AND campaign_id = NEW.campaign_id) THEN
    INSERT INTO public.chat_messages(campaign_id, cabinet_member_id, role, scope, sender_name, sender_role, content)
    VALUES (NEW.campaign_id, NEW.sender_id, 'assistant', 'inbox', NEW.sender_name, NEW.sender_role, v_content);
  ELSIF NEW.sender_kind = 'world_actor' AND EXISTS (SELECT 1 FROM public.world_actors WHERE id = NEW.sender_id AND campaign_id = NEW.campaign_id) THEN
    INSERT INTO public.chat_messages(campaign_id, world_actor_id, role, scope, sender_name, sender_role, content)
    VALUES (NEW.campaign_id, NEW.sender_id, 'assistant', 'inbox', NEW.sender_name, NEW.sender_role, v_content);
  END IF;
  RETURN NEW;
EXCEPTION WHEN others THEN
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS inbox_mirror_to_chat ON public.inbox_messages;
CREATE TRIGGER inbox_mirror_to_chat AFTER INSERT ON public.inbox_messages
FOR EACH ROW EXECUTE FUNCTION public.mirror_inbox_to_chat();