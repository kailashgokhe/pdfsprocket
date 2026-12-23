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
      'How to split PDF pages into separate files or ranges. Free steps to divide a PDF for email, uploads, and sharing.',
    path: '/guides/split-pdf-pages',
  },
  '/guides/jpg-to-pdf': {
    title: 'How to Convert JPG to PDF',
    description:
      'Convert JPG images to a PDF in the right order. Tips for scans, file size, and making the result easy to share.',
    path: '/guides/jpg-to-pdf',
  },
  '/guides/pdf-to-jpg': {
    title: 'How to Convert PDF to JPG',
    description: 'Convert PDF pages to JPG images for sharing, uploads, and previews. Simple steps and quality tips.',
    path: '/guides/pdf-to-jpg',
  },
  '/guides/rotate-pdf': {
    title: 'How to Rotate PDF Pages',
    description: 'Rotate a PDF online: turn sideways or upside-down pages left or right, fix one page or all pages, then download.',
    path: '/guides/rotate-pdf',
  },
  '/guides/protect-pdf': {
    title: 'How to Password Protect a PDF',
    description: 'Add a password to a PDF before sharing. Steps, safety tips, and what to check before sending.',
    path: '/guides/protect-pdf',
  },
  '/guides/unlock-pdf': {
    title: 'How to Unlock a PDF',
    description: 'Unlock a PDF when you have the password or permission. Remove restrictions and download an accessible copy.',
    path: '/guides/unlock-pdf',
  },
  '/guides/remove-pdf-pages': {
    title: 'How to Remove Pages From a PDF',
    description: 'Delete unwanted or blank pages from a PDF and download a clean document.',
    path: '/guides/remove-pdf-pages',
  },
  '/guides/word-to-pdf': {
    title: 'How to Convert Word to PDF',
    description: 'Convert Word DOC/DOCX files to PDF while keeping layout easy to share and print.',
    path: '/guides/word-to-pdf',
  },
  '/guides/sign-pdf': {
    title: 'How to Sign a PDF Online',
    description: 'Add a signature to a PDF without printing. Simple steps for forms and agreements.',
    path: '/guides/sign-pdf',
  },
  '/guides/organize-pdf-pages': {
    title: 'How to Organize PDF Pages',
    description: 'Reorder PDF pages into the right sequence before sharing, printing, or merging.',
    path: '/guides/organize-pdf-pages',
  },
  '/guides/watermark-pdf': {
    title: 'How to Add a Watermark to a PDF',
    description: 'Add a Draft or Confidential watermark to a PDF while keeping text readable.',
    path: '/guides/watermark-pdf',
  },
  '/guides/excel-to-pdf': {
    title: 'How to Convert Excel to PDF',
    description: 'Convert Excel spreadsheets to PDF for easy sharing and fixed formatting.',
    path: '/guides/excel-to-pdf',
  },
  '/guides/powerpoint-to-pdf': {
    title: 'How to Convert PowerPoint to PDF',
    description: 'Convert PowerPoint or PPT to PDF online. Keep slide layout stable and share a file anyone can open.',
    path: '/guides/powerpoint-to-pdf',
  },
  '/guides/repair-pdf': {
    title: 'How to Repair a Damaged PDF',
    description: 'Repair a damaged or corrupted PDF online. Try to recover a file that will not open and download the result.',
    path: '/guides/repair-pdf',
  },
  '/guides/concatenate-pdf': {
    title: 'How to Concatenate PDFs (Combine Files)',
    description: 'Concatenate PDFs by joining multiple PDF files into one document in the right order.',
    path: '/guides/concatenate-pdf',
  },
  '/guides/separate-pdf-pages': {
    title: 'How to Separate Pages in a PDF',
    description: 'Separate pages in a PDF by splitting or extracting the pages you need.',
    path: '/guides/separate-pdf-pages',
  },
  '/guides/redact-pdf': {
    title: 'How to Redact a PDF and Save a Redacted Copy',
    description: 'Redact sensitive information from a PDF and save a redacted copy after checking the result.',
    path: '/guides/redact-pdf',
  },
  '/guides/delete-pdf-pages': {
    title: 'How to Delete Pages From a PDF',
    description: 'Delete unwanted pages from a PDF and download a clean file. Simple steps for removing extra or blank pages.',
    path: '/guides/delete-pdf-pages',
  },
  '/guides/save-pdf-as-jpg': {
    title: 'How to Save a PDF as JPG',
    description: 'Save PDF pages as JPG images for sharing, uploads, and presentations. Quick steps and quality tips.',
    path: '/guides/save-pdf-as-jpg',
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
