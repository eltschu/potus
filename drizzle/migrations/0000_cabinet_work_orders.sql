CREATE OR REPLACE FUNCTION public.submit_cabinet_work(_campaign_id uuid, _week integer, _work_id text, _allocation jsonb, _memo text, _target_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.campaigns%ROWTYPE; a public.dept_actions%ROWTYPE; total numeric := 0; item jsonb; val numeric; pending boolean; labels text[]; impact jsonb := '{}'::jsonb; ds jsonb; k text; target_name text; title text; result_text text;
BEGIN
 SELECT * INTO c FROM public.campaigns WHERE id=_campaign_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Career not found'; END IF;
 IF c.mode <> 'secretary' OR c.game_status <> 'active' OR c.secretary_role NOT IN ('SECDEF','SECSTATE','SECTREAS') THEN RAISE EXCEPTION 'This career cannot issue cabinet work'; END IF;
 IF c.current_week <> _week THEN RAISE EXCEPTION 'Week changed. Reopen the briefing.'; END IF;
 IF _work_id NOT IN ('operations','strategy','oversight') THEN RAISE EXCEPTION 'Unknown work order'; END IF;
 IF length(trim(_memo)) < 40 OR length(_memo) > 2400 THEN RAISE EXCEPTION 'Include a recommendation, risk and contingency (40–2400 characters).'; END IF;
 IF jsonb_typeof(_allocation) <> 'array' OR jsonb_array_length(_allocation) <> 3 THEN RAISE EXCEPTION 'Three workstreams are required'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(_allocation) LOOP
  IF jsonb_typeof(item) <> 'number' THEN RAISE EXCEPTION 'Invalid allocation'; END IF;
  val := item::numeric;
  IF val < 0 OR val > 100 OR val <> trunc(val) THEN RAISE EXCEPTION 'Allocation must be whole percentages'; END IF;
  total := total + val;
 END LOOP;
 IF total <> 100 THEN RAISE EXCEPTION 'Allocate exactly 100 percent of available staff effort'; END IF;
 IF EXISTS (SELECT 1 FROM public.dept_actions WHERE campaign_id=c.id AND week=_week AND action_type='cabinet_work:'||_work_id) THEN RAISE EXCEPTION 'This work order has already been filed this week'; END IF;
 IF _target_id IS NOT NULL THEN
  SELECT coalesce(country,name) INTO target_name FROM public.world_actors WHERE id=_target_id AND campaign_id=c.id AND kind='country';
  IF NOT FOUND THEN RAISE EXCEPTION 'Counterpart is not in this career'; END IF;
 END IF;
 pending := _work_id='strategy';
 IF c.secretary_role='SECSTATE' AND pending AND _target_id IS NULL THEN RAISE EXCEPTION 'Select a counterpart for the negotiating mandate'; END IF;
 title := CASE c.secretary_role WHEN 'SECDEF' THEN CASE _work_id WHEN 'operations' THEN 'Readiness and sustainment plan' WHEN 'strategy' THEN 'Force posture recommendation' ELSE 'Acquisition oversight directive' END WHEN 'SECSTATE' THEN CASE _work_id WHEN 'operations' THEN 'Mission support and consular plan' WHEN 'strategy' THEN 'Negotiating mandate request' ELSE 'Foreign assistance review' END ELSE CASE _work_id WHEN 'operations' THEN 'Debt management and revenue operations' WHEN 'strategy' THEN 'Fiscal recommendation to the President' ELSE 'Financial stability supervision' END END;
 labels := CASE c.secretary_role WHEN 'SECDEF' THEN CASE _work_id WHEN 'operations' THEN ARRAY['Training','Maintenance','Personnel recovery'] WHEN 'strategy' THEN ARRAY['Intelligence assessment','Contingency logistics','Allied consultation'] ELSE ARRAY['Cost audit','Contract review','Delivery inspections'] END WHEN 'SECSTATE' THEN CASE _work_id WHEN 'operations' THEN ARRAY['Consular surge','Mission security','Political reporting'] WHEN 'strategy' THEN ARRAY['Bilateral consultations','Alliance coordination','Verification planning'] ELSE ARRAY['Program audit','Humanitarian monitoring','Local partner review'] END ELSE CASE _work_id WHEN 'operations' THEN ARRAY['Debt issuance planning','Revenue administration','Cash management'] WHEN 'strategy' THEN ARRAY['Revenue analysis','Spending review','Debt sustainability'] ELSE ARRAY['Bank examinations','Liquidity monitoring','Consumer protection'] END END;
 IF NOT pending THEN
  IF c.secretary_role='SECDEF' THEN impact := jsonb_build_object('readiness', round(((_allocation->>0)::numeric-34)/20,1),'morale',round(((_allocation->>2)::numeric-33)/25,1));
  ELSIF c.secretary_role='SECSTATE' THEN impact := jsonb_build_object('soft_power',round(((_allocation->>0)::numeric-34)/25,1),'alliance_cohesion',round(((_allocation->>2)::numeric-33)/25,1));
  ELSE impact := jsonb_build_object('revenue_growth',round(((_allocation->>1)::numeric-33)/100,2),'dollar_strength',round(((_allocation->>2)::numeric-33)/30,1)); END IF;
  ds := coalesce(c.dept_stats,'{}'::jsonb);
  FOR k IN SELECT jsonb_object_keys(impact) LOOP
   val := coalesce((ds->>k)::numeric,50)+(impact->>k)::numeric;
   IF k <> 'revenue_growth' THEN val := greatest(0,least(100,val)); END IF;
   ds := jsonb_set(ds,ARRAY[k],to_jsonb(val));
  END LOOP;
  UPDATE public.campaigns SET dept_stats=ds, updated_at=now() WHERE id=c.id;
 END IF;
 result_text := CASE WHEN pending THEN 'Pending presidential review — no deployment, treaty, tax or spending change authorized.' ELSE 'Delegated directive filed. Staff effort reassigned within existing resources; implementation and trade-offs will be reviewed at week end.' END;
 INSERT INTO public.dept_actions(campaign_id,week,department,action_type,title,details,outcome,stat_impact,approval_delta,presidential_delta,payload)
 VALUES(c.id,_week,c.secretary_role,'cabinet_work:'||_work_id,title,trim(_memo),result_text,impact,0,0,jsonb_build_object('status',CASE WHEN pending THEN 'pending' ELSE 'issued' END,'allocation',_allocation,'workstreams',labels,'target_id',_target_id,'target',target_name,'requires_potus',pending)) RETURNING * INTO a;
 INSERT INTO public.inbox_messages(campaign_id,week,sender_kind,sender_id,sender_name,sender_role,urgency,subject,body)
 VALUES(c.id,_week,'cabinet',c.id,coalesce(c.player_name,'Secretary'),c.secretary_role,'normal',title,result_text||E'\n\n'||trim(_memo));
 RETURN to_jsonb(a);
END; $$;
REVOKE ALL ON FUNCTION public.submit_cabinet_work(uuid,integer,text,jsonb,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_cabinet_work(uuid,integer,text,jsonb,text,uuid) TO authenticated;
COMMENT ON FUNCTION public.submit_cabinet_work(uuid,integer,text,jsonb,text,uuid) IS 'Owner-scoped, row-locked cabinet directives with bounded portfolio effects, one of each work order per week and presidential-review gating.';