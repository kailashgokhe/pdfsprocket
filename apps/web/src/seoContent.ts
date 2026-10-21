import type { ToolSummary } from './api.ts';

export interface PageSeo {
  title: string;
  description: string;
  path: string;
  robots?: string;
}

export const HOME_SEO: PageSeo = {
  title: 'Free Online PDF & Image Tools',
  description:
    'Merge, split, compress, convert and edit PDF and image files online for free. No sign-up, files auto-deleted after two hours.',
  path: '/',
};

export const LEGAL_SEO: Record<string, PageSeo> = {
  '/about': {
    title: 'About',
    description: 'Learn about PDFSprocket, a free privacy-first suite of PDF and image tools. No sign-up, ephemeral processing.',
    path: '/about',
  },
  '/contact': {
    title: 'Contact',
    description: 'Get in touch with the PDFSprocket team for support, feedback or business enquiries.',
    path: '/contact',
  },
  '/privacy': {
    title: 'Privacy Policy',
    description: 'How PDFSprocket handles your files and data. Uploads are processed transiently and removed after two hours.',
    path: '/privacy',
  },
  '/terms': {
    title: 'Terms of Service',
    description: 'The terms and conditions for using the PDFSprocket website and tools.',
    path: '/terms',
  },
  '/disclaimer': {
    title: 'Disclaimer',
    description: 'Important disclaimers about the use of PDFSprocket tools and their results.',
    path: '/disclaimer',
  },
};

export function toolSeo(tool: ToolSummary): PageSeo {
  const description = `${tool.summary} Free, no sign-up, and files are automatically deleted after two hours.`.slice(0, 300);
  return {
    title: tool.title,
    description,
    path: '/' + tool.id,
  };
}
