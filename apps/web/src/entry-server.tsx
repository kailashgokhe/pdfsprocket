import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { App } from './App.tsx';
import type { ToolSummary } from './api.ts';
import { publicPaths, seoForPath, jsonLdForPath, canonicalForPath, toolForPath, isPublicPath } from './siteMeta.ts';
import { SITE_ORIGIN, SITE_NAME } from './siteOrigin.ts';

export interface PageHead {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  jsonLd: Record<string, unknown>;
}

export function render(path: string, tools: ToolSummary[]): string {
  return renderToString(
    <StaticRouter location={path} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App initialTools={tools} />
    </StaticRouter>,
  );
}

export function headFor(path: string, tools: ToolSummary[]): PageHead {
  const tool = toolForPath(path, tools);
  const seo = seoForPath(path, tool);
  return {
    title: `${seo.title} | ${SITE_NAME}`,
    description: seo.description,
    canonical: canonicalForPath(path),
    robots: seo.robots ?? 'index, follow',
    jsonLd: jsonLdForPath(path, tool),
  };
}

export function routes(tools: ToolSummary[]): string[] {
  return publicPaths(tools);
}

export function isPublic(path: string, tools: ToolSummary[]): boolean {
  return isPublicPath(path, tools);
}

export function origin(): string {
  return SITE_ORIGIN;
}

export function siteName(): string {
  return SITE_NAME;
}
