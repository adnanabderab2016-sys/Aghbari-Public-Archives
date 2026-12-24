-- A command response is also the idempotency replay snapshot. Include the event
-- being committed so response history/version/eventCount obey one consistent contract.
BEGIN;

DO $decision_outcome_transition_snapshot$
DECLARE
  v_signature regprocedure := pg_catalog.to_regprocedure(
    'public.command_decision_outcome(uuid,text,text,integer,text,text,uuid,jsonb)'
  );
  v_before text;
  v_after text;
  v_old_block text :=
    '  v_new_snapshot:=public._decision_outcome_snapshot(v_org,p_outcome_id);'
    || pg_catalog.chr(10)
    || '  v_result:=pg_catalog.jsonb_build_object(''ok'',true,''duplicate'',false,''outcome'',v_new_snapshot);';
  v_new_block text :=
    '  v_new_snapshot:=public._decision_outcome_snapshot(v_org,p_outcome_id);'
    || pg_catalog.chr(10)
    || '  -- The new event is committed immediately after this response snapshot is stored.'
    || pg_catalog.chr(10)
    || '  -- Project it now so both the first response and idempotent replay are complete.'
    || pg_catalog.chr(10)
    || '  v_new_snapshot := v_new_snapshot || pg_catalog.jsonb_build_object('
    || pg_catalog.chr(10)
    || '    ''eventCount'',v_version + 1,'
    || pg_catalog.chr(10)
    || '    ''history'',coalesce(v_new_snapshot->''history'',''[]''::jsonb) || pg_catalog.jsonb_build_array('
    || pg_catalog.chr(10)
    || '      pg_catalog.jsonb_build_object('
    || pg_catalog.chr(10)
    || '        ''id'',p_event_id,'
    || pg_catalog.chr(10)
    || '        ''type'',p_event_type,'
    || pg_catalog.chr(10)
    || '        ''version'',v_version + 1,'
    || pg_catalog.chr(10)
    || '        ''actor'',pg_catalog.jsonb_build_object(''id'',v_actor::text,''role'',v_role),'
    || pg_catalog.chr(10)
    || '        ''at'',pg_catalog.now(),'
    || pg_catalog.chr(10)
    || '        ''reason'',v_payload->>''reason'','
    || pg_catalog.chr(10)
    || '        ''owner'',v_payload->>''ownerProfileId'','
    || pg_catalog.chr(10)
    || '        ''idempotencyKey'',p_idempotency_key'
    || pg_catalog.chr(10)
    || '      )'
    || pg_catalog.chr(10)
    || '    )'
    || pg_catalog.chr(10)
    || '  );'
    || pg_catalog.chr(10)
    || '  v_result:=pg_catalog.jsonb_build_object(''ok'',true,''duplicate'',false,''outcome'',v_new_snapshot);';
BEGIN
  IF v_signature IS NULL THEN
    RAISE EXCEPTION 'command_decision_outcome(uuid,text,text,integer,text,text,uuid,jsonb) is required';
  END IF;

  v_before := pg_catalog.pg_get_functiondef(v_signature);
  v_after := v_before;

  IF pg_catalog.strpos(v_after,v_new_block)=0 THEN
    IF pg_catalog.strpos(v_after,v_old_block)=0 THEN
      RAISE EXCEPTION 'decision outcome transition response snapshot anchor is missing';
    END IF;
    v_after := pg_catalog.replace(v_after,v_old_block,v_new_block);
  END IF;

  IF pg_catalog.strpos(v_after,v_new_block)=0 THEN
    RAISE EXCEPTION 'decision outcome command response does not include the committed event snapshot';
  END IF;

  IF v_after IS DISTINCT FROM v_before THEN
    EXECUTE v_after;
  END IF;
END
$decision_outcome_transition_snapshot$;

COMMENT ON FUNCTION public.command_decision_outcome(uuid,text,text,integer,text,text,uuid,jsonb) IS
  'Executes tenant-scoped decision transitions with source-validated MEASURE; the atomic response and idempotency result include the new append-only event so history, version and eventCount remain aligned.';

COMMIT;
