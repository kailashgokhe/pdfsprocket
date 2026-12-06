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
  if (tool) {
    const seo = toolSeo(tool);
    // Unavailable tools stay reachable but must not be indexed as working tools.
    if (tool.available === false) return { ...seo, robots: 'noindex, follow' };
    return seo;
  }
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
  const orgId = SITE_ORIGIN + '/#organization';
  const org = {
    '@type': 'Organization',
    '@id': orgId,
    name: SITE_NAME,
    url: SITE_ORIGIN,
    // Real site icon already shipped in apps/web/public. No founder, address,
    // phone number or social profiles are invented here.
    logo: SITE_ORIGIN + '/apple-touch-icon.png',
  };
  const orgRef = { '@id': orgId };
  const graph: Record<string, unknown>[] = [org];

  if (path === '/') {
    graph.push({
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_ORIGIN + '/',
      publisher: orgRef,
    });
  } else if (tool) {
    const toolUrl = canonicalForPath('/' + tool.id);
    if (tool.available === false) {
      // Unavailable tool: keep page/breadcrumb context, but do not claim a working
      // free SoftwareApplication or emit offer/FAQ rich-result signals.
      graph.push({
        '@type': 'WebPage',
        name: tool.title,
        description: tool.summary,
        url: toolUrl,
        publisher: orgRef,
      });
    } else {
      graph.push({
        '@type': 'SoftwareApplication',
        name: tool.title,
        description: tool.summary,
        url: toolUrl,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Web',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: orgRef,
      });
    }

    // Breadcrumb: Home > All tools > <tool>
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: 'All tools', item: SITE_ORIGIN + '/#tools' },
        { '@type': 'ListItem', position: 3, name: tool.title, item: toolUrl },
      ],
    });

    // FAQPage from the same FAQs rendered on the page (kept in sync via contentFor).
    // Omitted for unavailable tools to avoid promoting a non-working tool.
    if (tool.available !== false) {
      const faqs = contentFor(tool).faqs;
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
      author: orgRef,
      publisher: orgRef,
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
      name: LEGAL_SEO[path]?.title ?? (path === STATS_PATH ? 'Traffic stats' : 'Page not found'),
      url: canonicalForPath(path),
      publisher: orgRef,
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
