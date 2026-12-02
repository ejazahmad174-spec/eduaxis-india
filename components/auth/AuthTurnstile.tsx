'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Script from 'next/script';

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => string;
  reset: (widgetId?: string) => void;
};

type AuthTurnstileProps = {
  onToken: (token: string) => void;
  resetKey?: number;
};

/**
 * Shared CAPTCHA widget for Supabase email/password auth flows.
 * It renders only when the public Turnstile site key is configured.
 */
export default function AuthTurnstile({ onToken, resetKey = 0 }: AuthTurnstileProps) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const [error, setError] = useState('');

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  const renderWidget = useCallback(() => {
    const api = (window as Window & { turnstile?: TurnstileApi }).turnstile;
    if (!siteKey || !api || !containerRef.current || widgetIdRef.current) return;

    widgetIdRef.current = api.render(containerRef.current, {
      sitekey: siteKey,
      callback: (token) => {
        onTokenRef.current(token);
        setError('');
      },
      'expired-callback': () => {
        onTokenRef.current('');
      },
      'error-callback': () => {
        onTokenRef.current('');
        setError('CAPTCHA verification failed. Please try again.');
      },
    });
  }, [siteKey]);

  useEffect(() => {
    if (!siteKey) return;
    renderWidget();
  }, [renderWidget, siteKey]);

  useEffect(() => {
    if (!siteKey || !widgetIdRef.current) return;
    const api = (window as Window & { turnstile?: TurnstileApi }).turnstile;
    if (api) api.reset(widgetIdRef.current);
    onTokenRef.current('');
    setError('');
  }, [resetKey, siteKey]);

  useEffect(() => {
    return () => {
      const api = (window as Window & { turnstile?: TurnstileApi }).turnstile;
      if (widgetIdRef.current && api) api.reset(widgetIdRef.current);
      widgetIdRef.current = null;
    };
  }, []);

  if (!siteKey) return null;

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={renderWidget}
        onError={() => setError('CAPTCHA could not load. Please refresh and try again.')}
      />
      <div ref={containerRef} aria-label="Human verification" />
      {error && <p role="alert" style={{ margin: 0, color: '#b42318', fontSize: 13 }}>{error}</p>}
    </div>
  );
}
