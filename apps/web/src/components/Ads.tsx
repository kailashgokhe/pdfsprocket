import { useEffect, useState, useSyncExternalStore } from 'react';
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

type ConsentListener = () => void;
const consentListeners = new Set<ConsentListener>();
let consentValue: Consent = null;
let consentHydrated = false;
let settingsOpen = false;

function emitConsent() {
  for (const listener of consentListeners) listener();
}

function hydrateConsent() {
  if (consentHydrated || typeof window === 'undefined') return;
  consentValue = readConsent();
  consentHydrated = true;
}

function subscribeConsent(listener: ConsentListener) {
  consentListeners.add(listener);
  return () => {
    consentListeners.delete(listener);
  };
}

function getConsentSnapshot(): Consent {
  hydrateConsent();
  return consentValue;
}

function getConsentServerSnapshot(): Consent {
  return null;
}

function getSettingsOpenSnapshot(): boolean {
  return settingsOpen;
}

function getSettingsOpenServerSnapshot(): boolean {
  return false;
}

export function setConsent(value: Exclude<Consent, null>) {
  writeConsent(value);
  consentValue = value;
  settingsOpen = false;
  emitConsent();
}

export function openConsentSettings() {
  settingsOpen = true;
  emitConsent();
}

export function closeConsentSettings() {
  settingsOpen = false;
  emitConsent();
}

export function useConsent() {
  const consent = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);
  const isSettingsOpen = useSyncExternalStore(subscribeConsent, getSettingsOpenSnapshot, getSettingsOpenServerSnapshot);
  return {
    consent,
    decide: setConsent,
    settingsOpen: isSettingsOpen,
    openSettings: openConsentSettings,
    closeSettings: closeConsentSettings,
  };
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
  const { consent, decide, settingsOpen, closeSettings } = useConsent();
  const mounted = useMounted();
  const hasTracking = trackingConfigured();

  if (!mounted || !hasTracking) return null;
  if (consent !== null && !settingsOpen) return null;

  return (
    <div className="consent" role="dialog" aria-label="Cookie consent" aria-modal="false">
      <p>
        We use cookies for analytics and, when enabled, to show relevant ads through Google. Files
        you upload are never used for advertising. Read our <a href="/privacy">Privacy Policy</a> and{' '}
        <a href="/cookies">Cookie Policy</a>.
      </p>
      <div className="consent__actions">
        {settingsOpen && consent !== null && (
          <button type="button" className="btn btn--ghost" onClick={closeSettings}>Close</button>
        )}
        <button type="button" className="btn btn--ghost" onClick={() => decide('declined')}>Decline</button>
        <button type="button" className="btn" onClick={() => decide('accepted')}>Accept</button>
      </div>
    </div>
  );
}

export function CookieSettingsButton() {
  const { openSettings } = useConsent();
  const mounted = useMounted();
  if (!mounted || !trackingConfigured()) return null;
  return (
    <button type="button" className="footer__cookie" onClick={openSettings}>
      Cookie settings
    </button>
  );
}
