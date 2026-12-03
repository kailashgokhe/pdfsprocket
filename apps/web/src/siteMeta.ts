import { HOME_SEO, LEGAL_SEO, GUIDE_SEO, toolSeo, type PageSeo } from './seoContent.ts';
import { SITE_ORIGIN, SITE_NAME } from './siteOrigin.ts';
import { contentFor } from './toolContent.ts';
import type { ToolSummary } from './api.ts';

export const LEGAL_PATHS = Object.keys(LEGAL_SEO);
export const GUIDE_PATHS = Object.keys(GUIDE_SEO);
export const STATS_PATH = '/stats';

export function canonicalForPath(path: string): string {
  const clean = path === '/' ? '/' : '/' + path.replace(/^\/+/, '').replace(/\/+$/, '');
  return SITE_ORIGIN + clean;
}

export function seoForPath(path: string, tool?: ToolSummary): PageSeo {
  if (path === '/') return HOME_SEO;
  if (path === STATS_PATH) {
    return {
      title: 'Traffic stats',
      description: 'Private, cookieless traffic dashboard for PDFSprocket.',
      path,
      robots: 'noindex, nofollow',
    };
  }
  if (tool) return toolSeo(tool);
  const guide = GUIDE_SEO[path];
  if (guide) return guide;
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
  const graph: Record<string, unknown>[] = [];

  if (path === '/') {
    graph.push({
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_ORIGIN + '/',
      publisher: org,
    });
  } else if (tool) {
    graph.push({
      '@type': 'SoftwareApplication',
      name: tool.title,
      description: tool.summary,
      url: canonicalForPath('/' + tool.id),
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: org,
    });

    // Breadcrumb: Home > All tools > <tool>
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: 'All tools', item: SITE_ORIGIN + '/#tools' },
        { '@type': 'ListItem', position: 3, name: tool.title, item: canonicalForPath('/' + tool.id) },
      ],
    });

    // FAQPage from the same FAQs rendered on the page (kept in sync via contentFor).
    const faqs = contentFor(tool.id, tool.title, tool.summary).faqs;
    if (faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      });
    }
  } else if (GUIDE_SEO[path]) {
    const guide = GUIDE_SEO[path];
    graph.push({
      '@type': 'Article',
      headline: guide.title,
      description: guide.description,
      url: canonicalForPath(path),
      mainEntityOfPage: canonicalForPath(path),
      datePublished: '2026-12-03',
      dateModified: '2026-12-03',
      author: org,
      publisher: org,
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_ORIGIN + '/' },
    });
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: guide.title, item: canonicalForPath(path) },
      ],
    });
  } else {
    graph.push({
      '@type': 'WebPage',
      name: LEGAL_SEO[path]?.title ?? SITE_NAME,
      url: canonicalForPath(path),
      publisher: org,
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

export function toolForPath(path: string, tools: ToolSummary[]): ToolSummary | undefined {
  return tools.find((tool) => '/' + tool.id === path);
}

export function publicPaths(tools: ToolSummary[]): string[] {
  return ['/', ...LEGAL_PATHS, ...GUIDE_PATHS, STATS_PATH, ...tools.map((tool) => '/' + tool.id)];
}

export function isPublicPath(path: string, tools: ToolSummary[]): boolean {
  if (path === '/') return true;
  if (path === STATS_PATH) return true;
  if (GUIDE_SEO[path] || LEGAL_SEO[path]) return true;
  return tools.some((tool) => '/' + tool.id === path);
}
