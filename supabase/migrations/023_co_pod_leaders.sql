-- ============================================================================
-- Co-Pod Leaders
--
-- A value pod can now have more than one Pod Leader (PM). The ICOMM/QCOMM
-- seat still has one holder per pod.
--
-- 1. The one-holder-per-seat index from 020 now covers only the committee
--    seat.
-- 2. org_chart_move (from 021) no longer demotes the current Pod Leader when
--    someone else is made Pod Leader: they join the pod's Pod Leaders.
--    Filling the committee seat still displaces its holder. The function body
--    is otherwise unchanged.
-- ============================================================================

BEGIN;

DROP INDEX IF EXISTS pod_members_one_lead_per_seat;

CREATE UNIQUE INDEX IF NOT EXISTS pod_members_one_committee_per_pod
  ON pod_members (pod_id)
  WHERE pod_id IS NOT NULL AND seat = 'committee';

CREATE OR REPLACE FUNCTION org_chart_move(
  p_actor uuid,
  p_actor_name text,
  p_is_admin boolean,
  p_member uuid,
  p_pod uuid,
  p_seat text,
  p_copy boolean,
  p_index integer
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  r pod_members;
  v_holder pod_members;
  v_has_holder boolean := false;
  v_to_program text;
  v_to_number integer;
  v_seat text := CASE WHEN p_pod IS NULL THEN 'analyst' ELSE p_seat END;
  v_copy boolean;
  v_name text;
  v_holder_name text;
  v_kept boolean;
  v_before jsonb;
  v_change uuid;
  v_summary text;
  v_seat_label text;
BEGIN
  PERFORM org_chart_lock();

  IF p_seat IS NULL OR p_seat NOT IN ('committee', 'pm', 'analyst') THEN
    PERFORM org_chart_fail('PT400', 'Invalid seat');
  END IF;
  IF p_index IS NOT NULL AND p_index < 0 THEN
    PERFORM org_chart_fail('PT400', 'Invalid position');
  END IF;

  SELECT * INTO r FROM pod_members WHERE id = p_member;
  IF NOT FOUND THEN
    PERFORM org_chart_fail('PT404', 'That person is no longer on the roster');
  END IF;

  IF p_pod IS NOT NULL THEN
    SELECT program, number INTO v_to_program, v_to_number
    FROM pods WHERE id = p_pod;
    IF NOT FOUND THEN
      PERFORM org_chart_fail('PT404', 'Pod not found');
    END IF;
    IF v_seat = 'pm' AND v_to_program = 'quant' THEN
      PERFORM org_chart_fail('PT400', 'Systematic pods have no Pod Leader seat');
    END IF;
  END IF;

  IF coalesce(p_copy, false) AND v_seat <> 'committee' THEN
    PERFORM org_chart_fail('PT400', 'Only ICOMM/QCOMM seats can be shared across pods');
  END IF;

  IF NOT p_is_admin AND (
    coalesce(p_copy, false)
    OR NOT org_chart_leader_may_move(
      org_chart_led_pods(p_actor), r.pod_id, r.seat, p_pod, v_seat
    )
  ) THEN
    PERFORM org_chart_fail(
      'PT403',
      'Pod leaders can only move analysts between their pod and "Not in a pod yet"'
    );
  END IF;

  v_copy := coalesce(p_copy, false)
    AND r.pod_id IS NOT NULL
    AND r.pod_id IS DISTINCT FROM p_pod;
  v_name := org_chart_person_name(r);
  v_before := org_chart_scope(ARRAY[r.pod_id, p_pod], r.user_id, r.name);

  -- Reordering within one list.
  IF NOT v_copy
     AND r.pod_id IS NOT DISTINCT FROM p_pod
     AND (p_pod IS NULL OR (r.seat = 'analyst' AND v_seat = 'analyst')) THEN
    IF p_index IS NULL THEN
      RETURN NULL;
    END IF;
    PERFORM org_chart_place(p_pod, r.id, p_index);
    v_summary := format(
      'Moved %s to #%s in %s',
      v_name,
      least(p_index + 1, (SELECT count(*) FROM pod_members m
                          WHERE (p_pod IS NULL AND m.pod_id IS NULL)
                             OR (m.pod_id = p_pod AND m.seat = 'analyst'))),
      CASE WHEN p_pod IS NULL THEN '"Not in a pod yet"' ELSE 'Pod ' || v_to_number END
    );
    v_change := org_chart_record(
      p_actor, p_actor_name, 'move', v_summary,
      jsonb_build_object('memberId', r.id, 'podId', p_pod, 'index', p_index, 'reorder', true),
      v_before,
      org_chart_scope(ARRAY[r.pod_id, p_pod], r.user_id, r.name)
    );
    RETURN CASE WHEN v_change IS NULL THEN NULL
      ELSE jsonb_build_object('changeId', v_change, 'summary', v_summary) END;
  END IF;

  -- Already in that lead seat.
  IF NOT v_copy AND r.pod_id IS NOT DISTINCT FROM p_pod AND r.seat = v_seat THEN
    RETURN NULL;
  END IF;

  IF p_pod IS NOT NULL AND EXISTS (
    SELECT 1 FROM pod_members p
    WHERE p.id <> r.id AND p.pod_id = p_pod AND org_chart_same_person(p, r)
  ) THEN
    PERFORM org_chart_fail('PT409', format('%s is already in Pod %s', v_name, v_to_number));
  END IF;

  -- Vacate the committee seat first so the one-holder index never trips.
  -- A pod can have several Pod Leaders, so filling that seat displaces no one.
  IF p_pod IS NOT NULL AND v_seat = 'committee' THEN
    SELECT * INTO v_holder FROM pod_members
    WHERE pod_id = p_pod AND seat = v_seat AND id <> r.id
    LIMIT 1;
    v_has_holder := FOUND;
    IF v_has_holder THEN
      v_holder_name := org_chart_person_name(v_holder);
      PERFORM org_chart_vacate(v_holder);
    END IF;
  END IF;

  IF v_copy THEN
    INSERT INTO pod_members (pod_id, user_id, name, seat, sort_order)
    VALUES (
      p_pod,
      r.user_id,
      CASE WHEN r.user_id IS NULL THEN r.name END,
      v_seat,
      0
    );
  ELSIF p_pod IS NULL THEN
    v_kept := org_chart_vacate(r);
    -- Only admins order "Not in a pod yet"; leaders' moves go to the end.
    IF v_kept AND p_index IS NOT NULL AND p_is_admin THEN
      PERFORM org_chart_place(NULL, r.id, p_index);
    END IF;
  ELSE
    UPDATE pod_members
    SET pod_id = p_pod,
        seat = v_seat,
        sort_order = CASE
          WHEN r.pod_id IS NOT DISTINCT FROM p_pod THEN r.sort_order
          ELSE org_chart_next_sort(p_pod)
        END
    WHERE id = r.id;
    IF v_seat = 'analyst' AND p_index IS NOT NULL THEN
      PERFORM org_chart_place(p_pod, r.id, p_index);
    END IF;
  END IF;

  IF p_pod IS NOT NULL AND v_seat IN ('committee', 'pm') THEN
    v_seat_label := CASE
      WHEN v_seat = 'pm' THEN 'Pod Leader'
      WHEN v_to_program = 'value' THEN 'ICOMM'
      ELSE 'QCOMM'
    END;
    v_summary := format(
      '%s %s %s of Pod %s',
      CASE WHEN v_copy THEN 'Added' ELSE 'Made' END,
      v_name, v_seat_label, v_to_number
    );
    IF v_has_holder THEN
      v_summary := v_summary || ', replacing ' || v_holder_name;
    END IF;
  ELSIF r.pod_id IS NOT DISTINCT FROM p_pod THEN
    v_summary := format('Moved %s to Analyst in Pod %s', v_name, v_to_number);
  ELSE
    v_summary := format(
      'Moved %s from %s to %s',
      v_name, org_chart_pod_label(r.pod_id), org_chart_pod_label(p_pod)
    );
  END IF;

  v_change := org_chart_record(
    p_actor, p_actor_name, 'move', v_summary,
    jsonb_build_object(
      'memberId', r.id,
      'from', jsonb_build_object('podId', r.pod_id, 'seat', r.seat),
      'to', jsonb_build_object('podId', p_pod, 'seat', v_seat),
      'copy', v_copy,
      'displacedId', CASE WHEN v_has_holder THEN v_holder.id END
    ),
    v_before,
    org_chart_scope(ARRAY[r.pod_id, p_pod], r.user_id, r.name)
  );
  RETURN CASE WHEN v_change IS NULL THEN NULL
    ELSE jsonb_build_object('changeId', v_change, 'summary', v_summary) END;
END;
$$;

COMMIT;
