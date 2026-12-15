-- ============================================================================
-- Officer placement on the portal org chart
--
-- The org chart used to hard-code six leadership seats and guess each
-- officer's seat from keywords in their title. Admins now set placement on
-- each officer entry in Content → People → Officers instead:
--
--   chart_level    'top'      top row of the chart
--                  'reports'  the row reporting to the top
--                  NULL       listed separately under "Other officers"
--   leads_program  'value' | 'quant' | NULL
--                  named in that program's pod section header
--
-- Left-to-right order follows sort_order, and entries with the same title
-- share a card. Only the officers group uses these columns.
--
-- The backfill reproduces the old keyword matching, so the chart looks the
-- same right after this migration.
-- ============================================================================

BEGIN;

ALTER TABLE cms_people
  ADD COLUMN IF NOT EXISTS chart_level text
    CHECK (chart_level IN ('top', 'reports')),
  ADD COLUMN IF NOT EXISTS leads_program text
    CHECK (leads_program IN ('value', 'quant'));

UPDATE cms_people
SET
  chart_level = CASE
    WHEN title ~* '\mcoo\M|chief operating' THEN
      CASE WHEN title ~* 'quant|systematic|value|fundamental' THEN 'reports' END
    WHEN title ~* '\mcio\M|chief investment' THEN 'reports'
    WHEN title ~* '\mcto\M|chief technology' THEN 'reports'
    WHEN title ~* '\mceo\M|chief executive|^(co-?)?president\M' THEN 'top'
    WHEN title ~* 'education' THEN 'reports'
  END,
  leads_program = CASE
    WHEN title ~* '\mcoo\M|chief operating' THEN
      CASE
        WHEN title ~* 'quant|systematic' THEN 'quant'
        WHEN title ~* 'value|fundamental' THEN 'value'
      END
  END
WHERE group_slug = 'officers'
  AND title IS NOT NULL;

COMMIT;
