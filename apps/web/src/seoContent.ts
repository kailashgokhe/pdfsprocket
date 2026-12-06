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
  '/cookies': {
    title: 'Cookie Policy',
    description: 'How PDFSprocket uses cookies and local storage for analytics and advertising consent.',
    path: '/cookies',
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

export const GUIDE_SEO: Record<string, PageSeo> = {
  '/guides/compress-pdf-for-email': {
    title: 'Compress PDF for Email: Get Under 5 MB',
    description:
      'Step-by-step guide to compressing a PDF for email. Learn Gmail and Outlook limits, when to split a file, and how to keep text readable.',
    path: '/guides/compress-pdf-for-email',
  },
  '/guides/compress-pdf-under-1mb': {
    title: 'Compress PDF Under 1 MB: What Works',
    description:
      'Practical ways to reduce a PDF under 1 MB: choose the right compression level, split pages, and avoid ruining readable text.',
    path: '/guides/compress-pdf-under-1mb',
  },
  '/guides/merge-pdf-files': {
    title: 'How to Merge PDF Files Into One',
    description:
      'Learn how to merge PDF files into one document, keep pages in order, and fix common issues before sharing or printing.',
    path: '/guides/merge-pdf-files',
  },
  '/guides/split-pdf-pages': {
    title: 'How to Split a PDF Into Pages or Ranges',
    description:
      'Step-by-step guide to splitting a PDF into separate pages or ranges for email, uploads, and sharing.',
    path: '/guides/split-pdf-pages',
  },
  '/guides/jpg-to-pdf': {
    title: 'How to Convert JPG to PDF',
    description:
      'Convert JPG images to a PDF in the right order. Tips for scans, file size, and making the result easy to share.',
    path: '/guides/jpg-to-pdf',
  },
};

// Keep the SEO title distinct from the on-page H1 where it helps search
// snippets, but never stuff keywords or promise a guaranteed file size.
const TOOL_SEO_OVERRIDES: Record<string, Partial<Pick<PageSeo, 'title' | 'description'>>> = {
  'compress-pdf': {
    title: 'Compress PDF Online Free – Reduce PDF Size',
    description:
      'Compress PDF online free — no sign-up, no watermark. Reduce PDF size for email and get under 1 MB when possible. Files auto-delete after two hours.',
  },
  'redact-pdf': {
    description:
      'Redact PDF permanently removes sensitive content by flattening pages so hidden text cannot be recovered. Free, no sign-up, files auto-delete in 2 hours.',
  },
};

export function toolSeo(tool: ToolSummary): PageSeo {
  const override = TOOL_SEO_OVERRIDES[tool.id];
  const description =
    override?.description ??
    `${tool.summary} Free, no sign-up, and files are automatically deleted after two hours.`.slice(0, 300);
  return {
    title: override?.title ?? tool.title,
    description,
    path: '/' + tool.id,
  };
}
