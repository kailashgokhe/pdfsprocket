import { useEffect } from 'react';
import { useConsent } from './Ads.tsx';
import { gaMeasurementId } from '../tracking.ts';

let loaded = false;

function loadGa(id: string) {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(script);
  const inline = document.createElement('script');
  inline.textContent = `window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${id}', { anonymize_ip: true });`;
  document.head.appendChild(inline);
}

export function GoogleAnalytics() {
  const { consent } = useConsent();
  useEffect(() => {
    const id = gaMeasurementId();
    if (!id || consent !== 'accepted') return;
    loadGa(id);
  }, [consent]);
  return null;
}
