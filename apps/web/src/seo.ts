import { useEffect } from 'react';
import { SITE_ORIGIN as CDN_ORIGIN, SITE_NAME } from './siteOrigin.ts';

const SITE = SITE_NAME;

function setMeta(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let el = document.head.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function setJsonLd(data: unknown) {
  // The prerendered HTML already contains the JSON-LD block. Prefer its id,
  // then fall back to any schema script, so client navigation updates the
  // existing block instead of adding a duplicate one.
  let el = document.getElementById('pdfsprocket-jsonld') as HTMLScriptElement | null;
  if (!el) el = document.head.querySelector('script[type="application/ld+json"]');
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = 'pdfsprocket-jsonld';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export function useSeo(opts: { title: string; description: string; path: string; robots?: string; jsonLd?: unknown }) {
  useEffect(() => {
    const fullTitle = `${opts.title} | ${SITE}`;
    document.title = fullTitle;
    const url = CDN_ORIGIN + (opts.path.startsWith('/') ? opts.path : `/${opts.path}`);
    setMeta('description', opts.description);
    setMeta('robots', opts.robots ?? 'index, follow');
    setMeta('og:title', fullTitle, 'property');
    setMeta('og:description', opts.description, 'property');
    setMeta('og:type', 'website', 'property');
    setMeta('og:url', url, 'property');
    setMeta('twitter:card', 'summary');
    setMeta('twitter:title', fullTitle);
    setMeta('twitter:description', opts.description);
    setLink('canonical', url);
    if (opts.jsonLd) setJsonLd(opts.jsonLd);
  }, [opts.title, opts.description, opts.path, opts.robots, opts.jsonLd]);
}

export { SITE_ORIGIN, SITE_NAME } from './siteOrigin.ts';
