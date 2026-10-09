/** Ghostscript binary names, in preference order per platform. */
export const GHOSTSCRIPT = ['gs', 'gswin64c', 'gswin32c'];

/** qpdf binary name. */
export const QPDF = ['qpdf'];

/** LibreOffice headless binary names. */
export const SOFFICE = ['soffice', 'libreoffice'];

/** ocrmypdf binary name. */
export const OCRMYPDF = ['ocrmypdf'];

export function truncate(text: string, max = 300): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}
