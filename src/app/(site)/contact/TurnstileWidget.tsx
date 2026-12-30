'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { TURNSTILE_SITE_KEY } from '@/lib/turnstile';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: Record<string, unknown>
      ) => string | undefined;
      remove: (widgetId: string) => void;
    };
  }
}

/**
 * Runs the bot check on mount and reports the token (null once it expires;
 * Turnstile then refreshes it itself). Stays hidden unless the visitor has to
 * interact. Tokens are single use: remount with a new `key` for another.
 */
export function TurnstileWidget({
  onToken,
}: {
  onToken: (token: string | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const { turnstile } = window;
    if (!ready || !turnstile || !containerRef.current) return;
    const widgetId = turnstile.render(containerRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      action: 'contact',
      theme: 'dark',
      appearance: 'interaction-only',
      callback: (token: string) => onToken(token),
      'expired-callback': () => onToken(null),
      'error-callback': () => onToken(null),
    });
    return () => {
      onToken(null);
      if (widgetId) turnstile.remove(widgetId);
    };
  }, [ready, onToken]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
      />
      <div ref={containerRef} />
    </>
  );
}
