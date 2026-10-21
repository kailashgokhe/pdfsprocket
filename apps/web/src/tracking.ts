// Central place for optional, consent-gated tracking configuration.
//
// All values come from build-time VITE_* variables (public by definition).
// Every accessor returns `null` when the variable is missing or malformed, so
// ads/analytics simply stay disabled instead of loading with a fake ID.

export function adsensePublisherId(): string | null {
  const id = import.meta.env.VITE_ADSENSE_PUBLISHER_ID?.trim();
  if (!id || !/^ca-pub-\d{10,}$/.test(id)) return null;
  return id;
}

// AdSense ad-unit slot IDs are numeric (e.g. 1234567890). If none is configured
// we render no ad container at all rather than emitting an empty <ins>.
export function adsenseSlotId(): string | null {
  const id = import.meta.env.VITE_ADSENSE_SLOT_ID?.trim();
  if (!id || !/^\d{6,}$/.test(id)) return null;
  return id;
}

export function gaMeasurementId(): string | null {
  const id = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
  if (!id || !/^G-[A-Z0-9]+$/i.test(id)) return null;
  return id;
}

export function adsConfigured(): boolean {
  return adsensePublisherId() !== null;
}

export function analyticsConfigured(): boolean {
  return gaMeasurementId() !== null;
}

// True when any consent-gated tracking (ads and/or analytics) is configured.
// The consent banner is shown whenever this is true, so analytics can run when
// it is configured independently of ads.
export function trackingConfigured(): boolean {
  return adsConfigured() || analyticsConfigured();
}
