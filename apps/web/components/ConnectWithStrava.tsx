'use client';

import { useId, useRef, useState } from 'react';
import type { Locale } from '@werunners/core';
import { track } from '@/lib/analytics';

/**
 * Official "Connect with Strava" button (Strava Brand Guidelines, 48 px tall, unchanged) plus the
 * checkbox to accept the privacy policy and terms. Without it the button does not go to Strava;
 * the connect route checks it again on the server.
 */
export function ConnectWithStrava({ placement, locale, accepted: acceptedBefore }: { placement: 'hero' | 'header' | 'retry'; locale: Locale; accepted: boolean }) {
  const es = locale === 'es';
  const id = useId();
  const box = useRef<HTMLInputElement>(null);
  const [accepted, setAccepted] = useState(acceptedBefore);
  const [warn, setWarn] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <a
        href="/api/strava/connect?accept=1"
        aria-label="Connect with Strava"
        style={{ display: 'inline-block', lineHeight: 0 }}
        onClick={(e) => {
          if (!accepted) {
            e.preventDefault();
            setWarn(true);
            box.current?.focus();
            return;
          }
          track('strava_connect_click', { placement });
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/strava/btn_strava_connect_with_orange.svg" alt="Connect with Strava" width={237} height={48} />
      </a>
      <label htmlFor={id} className="consent">
        <input
          ref={box}
          id={id}
          type="checkbox"
          checked={accepted}
          onChange={(e) => {
            setAccepted(e.target.checked);
            if (e.target.checked) setWarn(false);
          }}
          aria-describedby={warn ? `${id}-warn` : undefined}
        />
        <span>
          {es ? 'Acepto la ' : 'I accept the '}
          <a href="/privacy" target="_blank" rel="noopener">{es ? 'Política de privacidad' : 'Privacy Policy'}</a>
          {es ? ' y los ' : ' and the '}
          <a href="/terms" target="_blank" rel="noopener">{es ? 'Términos de uso' : 'Terms of Use'}</a>
        </span>
      </label>
      {warn && (
        <p id={`${id}-warn`} role="alert" className="consent__warn">
          {es ? 'Marca la casilla para continuar.' : 'Check the box to continue.'}
        </p>
      )}
    </div>
  );
}
