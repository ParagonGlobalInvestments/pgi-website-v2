/**
 * Contact form: shared between the public form, its API, and the admin inbox.
 * Limits match the CHECK constraints in `024_contact_messages.sql`.
 */

export const CONTACT_TOPICS = ['sponsorship', 'chapter', 'general'] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const CONTACT_TOPIC_LABELS: Record<ContactTopic, string> = {
  sponsorship: 'Sponsorship / partnership',
  chapter: 'Start a chapter',
  general: 'General question',
};

export const CONTACT_LIMITS = {
  name: 100,
  email: 254,
  school: 150,
  message: 5000,
} as const;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ContactSubmission {
  topic: ContactTopic;
  name: string;
  email: string;
  school: string | null;
  message: string;
}

/** Row shape of `contact_messages`. */
export interface ContactMessage extends ContactSubmission {
  id: string;
  created_at: string;
  handled_at: string | null;
}

export function isContactTopic(value: unknown): value is ContactTopic {
  return CONTACT_TOPICS.includes(value as ContactTopic);
}

/** Sponsors usually aren't writing on behalf of a school. */
export function isSchoolRequired(topic: string): boolean {
  return topic !== 'sponsorship';
}

export type ParsedContact =
  | { ok: true; data: ContactSubmission }
  | { ok: false; error: string };

/** Trim and validate an untrusted request body. */
export function parseContactSubmission(body: unknown): ParsedContact {
  const raw = (body && typeof body === 'object' ? body : {}) as Record<
    string,
    unknown
  >;
  const text = (key: string) => {
    const value = raw[key];
    return typeof value === 'string' ? value.trim() : '';
  };

  const { topic } = raw;
  if (!isContactTopic(topic)) {
    return { ok: false, error: 'Choose a reason for reaching out' };
  }

  const fields = {
    name: text('name'),
    email: text('email'),
    school: text('school'),
    message: text('message'),
  };

  if (!fields.name) return { ok: false, error: 'Name is required' };
  if (!EMAIL_PATTERN.test(fields.email)) {
    return { ok: false, error: 'Enter a valid email address' };
  }
  if (!fields.school && isSchoolRequired(topic)) {
    return { ok: false, error: 'School is required' };
  }
  if (!fields.message) return { ok: false, error: 'Message is required' };

  for (const key of ['name', 'email', 'school', 'message'] as const) {
    if (fields[key].length > CONTACT_LIMITS[key]) {
      return {
        ok: false,
        error: `Keep ${key} to ${CONTACT_LIMITS[key]} characters or fewer`,
      };
    }
  }

  return {
    ok: true,
    data: { topic, ...fields, school: fields.school || null },
  };
}
