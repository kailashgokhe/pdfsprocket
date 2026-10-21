import { useEffect, useState } from 'react';
import { adsensePublisherId, adsenseSlotId, trackingConfigured } from '../tracking.ts';

const CONSENT_KEY = 'pdfsprocket.consent';

export type Consent = 'accepted' | 'declined' | null;

export function readConsent(): Consent {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === 'accepted' || value === 'declined' ? value : null;
  } catch {
    return null;
  }
}

export function writeConsent(value: Exclude<Consent, null>) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* storage unavailable */
  }
}

export function useConsent() {
  const [consent, setConsent] = useState<Consent>(() => readConsent());
  const decide = (value: Exclude<Consent, null>) => {
    writeConsent(value);
    setConsent(value);
  };
  return { consent, decide };
}

let scriptRequested = false;

function loadAdsenseScript(client: string) {
  if (scriptRequested || typeof document === 'undefined') return;
  if (document.querySelector('script[data-pdfsprocket-adsense]')) return;
  scriptRequested = true;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.dataset.pdfsprocketAdsense = 'true';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
  document.head.appendChild(script);
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdsenseAutoAds() {
  const { consent } = useConsent();
  const client = adsensePublisherId();

  useEffect(() => {
    if (!client || consent !== 'accepted') return;
    loadAdsenseScript(client);
  }, [client, consent]);

  return null;
}

export function AdSlot({ slot, format = 'auto' }: { slot?: string; format?: string }) {
  const { consent } = useConsent();
  const client = adsensePublisherId();
  // Use an explicitly passed slot, otherwise the configured VITE slot. If
  // neither exists we render nothing (never an empty/invalid <ins>).
  const resolvedSlot = slot ?? adsenseSlotId();
  const mounted = useMounted();
  const enabled = mounted && Boolean(client) && Boolean(resolvedSlot) && consent === 'accepted';

  useEffect(() => {
    if (!enabled || !client) return;
    loadAdsenseScript(client);
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* ad blocked */
    }
  }, [enabled, client]);

  if (!enabled || !client || !resolvedSlot) return null;

  return (
    <div className="ad-slot">
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-slot={resolvedSlot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}

function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function ConsentBanner() {
  const { consent, decide } = useConsent();
  const mounted = useMounted();
  const hasTracking = trackingConfigured();

  if (!mounted || !hasTracking || consent !== null) return null;

  return (
    <div className="consent" role="dialog" aria-label="Cookie consent">
      <p>
        We use cookies for analytics and to show relevant ads. You can accept or decline. Files you
        upload are never used for advertising.
      </p>
      <div className="consent__actions">
        <button type="button" className="btn btn--ghost" onClick={() => decide('declined')}>Decline</button>
        <button type="button" className="btn" onClick={() => decide('accepted')}>Accept</button>
      </div>
    </div>
  );
}
