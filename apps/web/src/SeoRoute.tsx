import { useMemo } from 'react';
import { useSeo } from './seo.ts';
import { seoForPath, jsonLdForPath } from './siteMeta.ts';
import type { ToolSummary } from './api.ts';

export function SeoForPath({ path, tool }: { path: string; tool?: ToolSummary }) {
  const seo = useMemo(() => seoForPath(path, tool), [path, tool]);
  const jsonLd = useMemo(() => jsonLdForPath(path, tool), [path, tool]);
  useSeo({ ...seo, jsonLd });
  return null;
}
