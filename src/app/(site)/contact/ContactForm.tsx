'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { SCHOOL_LABELS } from '@/components/portal/constants';
import {
  CONTACT_LIMITS,
  CONTACT_TOPICS,
  CONTACT_TOPIC_LABELS,
  EMAIL_PATTERN,
  isSchoolRequired,
  type ContactTopic,
} from '@/lib/contact';
import { TurnstileWidget } from './TurnstileWidget';

interface ContactFormValues {
  topic: ContactTopic | '';
  name: string;
  email: string;
  /** A school name, or OTHER_SCHOOL when it's typed into `otherSchool`. */
  school: string;
  otherSchool: string;
  message: string;
  /** Honeypot, see /api/contact */
  extra: string;
}

const OTHER_SCHOOL = 'other';

const EMPTY_CONTACT_FORM: ContactFormValues = {
  topic: '',
  name: '',
  email: '',
  school: '',
  otherSchool: '',
  message: '',
  extra: '',
};

const FIELD_CLASS =
  'w-full min-h-12 px-4 py-3 bg-gray-800 border border-gray-500 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent aria-[invalid=true]:border-red-400 text-white text-base transition-colors';

const SEND_FAILED =
  'Your message could not be sent. Please try again, or reach us on LinkedIn or Instagram.';

const NOT_VERIFIED =
  "We couldn't confirm you're not a bot yet. Wait a few seconds and try again, or reach us on LinkedIn or Instagram.";

function required(label: string, max: number) {
  return {
    validate: (value: string) => value.trim() !== '' || `${label} is required`,
    maxLength: {
      value: max,
      message: `Keep this to ${max} characters or fewer`,
    },
  };
}

function Field({
  id,
  label,
  optional = false,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-300 mb-2"
      >
        {label}
        {optional && <span className="text-gray-400"> (optional)</span>}
      </label>
      {children}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-sm text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function ContactForm() {
  const {
    register,
    handleSubmit,
    reset,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    mode: 'onTouched',
    defaultValues: EMPTY_CONTACT_FORM,
  });
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  // Bumped after each attempt, because a token only works once.
  const [attempt, setAttempt] = useState(0);
  const sentRef = useRef<HTMLDivElement>(null);

  // The submit button is gone once sent, so move focus to the confirmation.
  useEffect(() => {
    if (sent) sentRef.current?.focus();
  }, [sent]);

  const topic = useWatch({ control, name: 'topic' });
  const school = useWatch({ control, name: 'school' });
  const schoolRequired = isSchoolRequired(topic);

  const onSubmit = async ({ otherSchool, ...values }: ContactFormValues) => {
    if (!token) {
      setSendError(NOT_VERIFIED);
      return;
    }
    setSendError(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          school: values.school === OTHER_SCHOOL ? otherSchool : values.school,
          turnstileToken: token,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        // 4xx messages say what to fix; anything else gets the fallback.
        setSendError((res.status < 500 && json?.error) || SEND_FAILED);
        return;
      }
    } catch {
      setSendError(SEND_FAILED);
      return;
    } finally {
      setAttempt(n => n + 1);
    }
    reset(EMPTY_CONTACT_FORM);
    setSent(true);
  };

  if (sent) {
    return (
      <div ref={sentRef} tabIndex={-1} role="status" className="outline-none">
        <p className="text-gray-300 mb-6 text-sm md:text-base font-light leading-relaxed">
          Thanks for reaching out. We received your message.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="px-6 py-3 border border-gray-500 hover:border-white text-white font-medium rounded-md text-sm md:text-base transition-colors"
        >
          Send another message
        </button>
      </div>
    );
  }

  const aria = (id: keyof ContactFormValues) => ({
    id,
    'aria-invalid': errors[id] ? true : undefined,
    'aria-describedby': errors[id] ? `${id}-error` : undefined,
    className: FIELD_CLASS,
  });

  return (
    <form
      method="post"
      noValidate
      aria-labelledby="contact-form-heading"
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 md:space-y-6"
    >
      <Field
        id="topic"
        label="What are you reaching out about?"
        error={errors.topic?.message}
      >
        <select
          {...aria('topic')}
          required
          {...register('topic', {
            required: 'Choose an option',
            // School may no longer be required for the new topic.
            onChange: () => clearErrors('school'),
          })}
        >
          <option value="" disabled>
            Select an option
          </option>
          {CONTACT_TOPICS.map(value => (
            <option key={value} value={value}>
              {CONTACT_TOPIC_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field id="name" label="Name" error={errors.name?.message}>
        <input
          {...aria('name')}
          type="text"
          autoComplete="name"
          required
          {...register('name', required('Name', CONTACT_LIMITS.name))}
        />
      </Field>

      <Field id="email" label="Email" error={errors.email?.message}>
        <input
          {...aria('email')}
          type="email"
          autoComplete="email"
          required
          {...register('email', {
            validate: value =>
              EMAIL_PATTERN.test(value.trim()) || 'Enter a valid email address',
            maxLength: {
              value: CONTACT_LIMITS.email,
              message: 'That email address is too long',
            },
          })}
        />
      </Field>

      <Field
        id="school"
        label="School"
        optional={!schoolRequired}
        error={errors.school?.message}
      >
        <select
          {...aria('school')}
          required={schoolRequired}
          {...register('school', {
            validate: (value, values) =>
              !isSchoolRequired(values.topic) ||
              value !== '' ||
              'School is required',
          })}
        >
          <option value="" disabled={schoolRequired}>
            Select a school
          </option>
          {Object.values(SCHOOL_LABELS).map(label => (
            <option key={label} value={label}>
              {label}
            </option>
          ))}
          <option value={OTHER_SCHOOL}>Other</option>
        </select>
      </Field>

      {school === OTHER_SCHOOL && (
        <Field
          id="otherSchool"
          label="Your school's name"
          error={errors.otherSchool?.message}
        >
          <input
            {...aria('otherSchool')}
            type="text"
            autoComplete="off"
            required
            {...register('otherSchool', {
              ...required("Your school's name", CONTACT_LIMITS.school),
              shouldUnregister: true,
            })}
          />
        </Field>
      )}

      <Field id="message" label="Message" error={errors.message?.message}>
        <textarea
          {...aria('message')}
          rows={6}
          required
          {...register('message', required('Message', CONTACT_LIMITS.message))}
        />
      </Field>

      <div aria-hidden="true" className="hidden">
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register('extra')}
        />
      </div>

      <TurnstileWidget key={attempt} onToken={setToken} />

      {sendError && (
        <p role="alert" className="text-sm text-red-400">
          {sendError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="min-h-12 px-6 py-3 bg-pgi-light-blue hover:bg-[#1f4287] text-white font-medium rounded-md text-sm md:text-base transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {isSubmitting ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
