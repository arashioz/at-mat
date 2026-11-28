'use client';

import { useCallback, useEffect, useState } from 'react';
import './captcha-field.css';

type Challenge = { token: string; svg: string };

// Renders a server-issued challenge. The answer never leaves the server in plain text.
export function CaptchaField({ disabled }: { disabled?: boolean }) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);

  const load = useCallback(async () => {
    setFailed(false);
    setChallenge(null);
    try {
      const response = await fetch('/api/captcha', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('captcha');
      setChallenge(await response.json() as Challenge);
      setRound(value => value + 1);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="captcha-field">
      <div className="captcha-field__image" aria-live="polite">
        {challenge ? (
          // eslint-disable-next-line @next/next/no-img-element -- server-generated SVG shown as a data URI, never injected as markup
          <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(challenge.svg)}`} alt="کد امنیتی را از تصویر بخوان" width={180} height={60} />
        ) : (
          <span className="captcha-field__placeholder">{failed ? 'بارگذاری کد امنیتی انجام نشد.' : 'در حال بارگذاری کد…'}</span>
        )}
        <button type="button" className="captcha-field__refresh" onClick={() => void load()} disabled={disabled}>کد جدید</button>
      </div>
      <label className="captcha-field__input">
        <span>کد نمایش داده‌شده</span>
        <input key={round} className="at-control" name="captchaAnswer" dir="ltr" autoComplete="off" required maxLength={12}
          disabled={disabled || !challenge} />
      </label>
      <input type="hidden" name="captchaToken" value={challenge?.token ?? ''} />
    </div>
  );
}
