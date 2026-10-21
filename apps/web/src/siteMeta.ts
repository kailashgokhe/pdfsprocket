import { HOME_SEO, LEGAL_SEO, toolSeo, type PageSeo } from './seoContent.ts';
import { SITE_ORIGIN, SITE_NAME } from './siteOrigin.ts';
import type { ToolSummary } from './api.ts';

export const LEGAL_PATHS = Object.keys(LEGAL_SEO);

export function canonicalForPath(path: string): string {
  const clean = path === '/' ? '/' : '/' + path.replace(/^\/+/, '').replace(/\/+$/, '');
  return SITE_ORIGIN + clean;
}

export function seoForPath(path: string, tool?: ToolSummary): PageSeo {
  if (path === '/') return HOME_SEO;
  if (tool) return toolSeo(tool);
  const legal = LEGAL_SEO[path];
  if (legal) return legal;
  return {
    title: 'Page not found',
    description: 'The page you requested could not be found. Return to PDFSprocket to use the free PDF and image tools.',
    path,
    robots: 'noindex, follow',
  };
}

export function jsonLdForPath(path: string, tool?: ToolSummary): Record<string, unknown> {
  const org = { '@type': 'Organization', name: SITE_NAME, url: SITE_ORIGIN };
  if (path === '/') {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_ORIGIN + '/',
      publisher: org,
    };
  }
  if (tool) {
    return {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: tool.title,
      description: tool.summary,
      url: canonicalForPath('/' + tool.id),
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: org,
    };
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: LEGAL_SEO[path]?.title ?? SITE_NAME,
    url: canonicalForPath(path),
    publisher: org,
  };
}

export function toolForPath(path: string, tools: ToolSummary[]): ToolSummary | undefined {
  return tools.find((tool) => '/' + tool.id === path);
}

export function publicPaths(tools: ToolSummary[]): string[] {
  return ['/', ...LEGAL_PATHS, ...tools.map((tool) => '/' + tool.id)];
}

export function isPublicPath(path: string, tools: ToolSummary[]): boolean {
  if (path === '/') return true;
  if (LEGAL_SEO[path]) return true;
  return tools.some((tool) => '/' + tool.id === path);
}
