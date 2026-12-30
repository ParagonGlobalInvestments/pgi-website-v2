-- ============================================================================
-- Contact form submissions
--
-- Written by POST /api/contact and read by admins at /portal/messages, both
-- through the service-role client. RLS is on with no policies, so
-- anon/authenticated can't read or write submissions directly (see 018).
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL CHECK (topic IN ('sponsorship', 'chapter', 'general')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  school text CHECK (char_length(school) BETWEEN 1 AND 150),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz -- null while the message is still open
);

CREATE INDEX IF NOT EXISTS contact_messages_created_at_idx
  ON contact_messages (created_at DESC);

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON contact_messages FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON contact_messages TO service_role;

COMMIT;
