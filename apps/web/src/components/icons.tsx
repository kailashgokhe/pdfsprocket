// Brand mark: a red rounded badge holding a white "page" whose folded corner
// and punched sprocket-gear hole read as "PDF + sprocket". `fillRule="evenodd"`
// turns the gear sub-path into a hole so the red badge shows through.
const PAGE_PATH =
  'M13 6 H22 L28 12 V32 A2 2 0 0 1 26 34 H13 A2 2 0 0 1 11 32 V8 A2 2 0 0 1 13 6 Z';
const GEAR_PATH =
  'M18.92 18.23 L19.24 16.55 L20.76 16.55 L21.08 18.23 L22.32 18.74 L23.74 17.78 L24.82 18.86 L23.86 20.28 L24.37 21.52 L26.05 21.84 L26.05 23.36 L24.37 23.68 L23.86 24.92 L24.82 26.34 L23.74 27.42 L22.32 26.46 L21.08 26.97 L20.76 28.65 L19.24 28.65 L18.92 26.97 L17.68 26.46 L16.26 27.42 L15.18 26.34 L16.14 24.92 L15.63 23.68 L13.95 23.36 L13.95 21.84 L15.63 21.52 L16.14 20.28 L15.18 18.86 L16.26 17.78 L17.68 18.74 Z';

export function SprocketMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#e5322d" />
      <path d={`${PAGE_PATH} ${GEAR_PATH}`} fillRule="evenodd" fill="#ffffff" />
      <path d="M22 6 L28 12 L22 12 Z" fill="#f4b8b4" />
    </svg>
  );
}

const ICONS: Record<string, string> = {
  'merge-pdf': 'M6 4h8l4 4v12H6z M14 4v4h4',
  'split-pdf': 'M12 3v18 M5 7l-2 5 2 5 M19 7l2 5-2 5',
  'rotate-pdf': 'M4 12a8 8 0 1 1 2.3 5.6 M4 20v-4h4',
  'compress-pdf': 'M6 3v18m6-18v18m6-18v18',
  'remove-pages': 'M6 6l12 12M18 6L6 18',
  'extract-pages': 'M5 15l4-4 4 4M9 11V3',
  'organize-pdf': 'M3 7h18M3 12h12M3 17h6',
  'pdf-to-jpg': 'M4 4h6v6H4zM14 14h6v6h-6zM14 4h6v6h-6z',
  'jpg-to-pdf': 'M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z',
  'png-to-pdf': 'M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z',
  'word-to-pdf': 'M6 4h12v16H6zM8 8h8M8 12h8M8 16h5',
  'excel-to-pdf': 'M4 5h16v14H4zM7 9h10M7 12h10M7 15h6',
  'powerpoint-to-pdf': 'M6 4h12v16H6zM8 9l8-2M8 12h8M8 16h5',
  'watermark-pdf': 'M4 4h16v16H4zM12 8l4 8H8z',
  'page-numbers': 'M4 6h16M4 12h16M4 18h10',
  'protect-pdf': 'M12 3a5 5 0 00-5 5v3H5v10h14V11h-2V8a5 5 0 00-5-5zm0 2a3 3 0 013 3v3h-6V8a3 3 0 013-3z',
  'unlock-pdf': 'M12 3a5 5 0 015 5v3h2v10H5V11h7V8a3 3 0 00-3-3 3 3 0 00-3 3H6a5 5 0 015-5z',
  'repair-pdf': 'M4 12a8 8 0 0114-6M4 12v-4h4M20 12a8 8 0 01-14 6M20 12v4h-4',
  'redact-pdf': 'M4 4h16v16H4zM8 8l8 8M16 8L8 16',
  'sign-pdf': 'M12 4l-6 16m10-10l-4-4m4 4l-4 4',
  'crop-pdf': 'M6 6h8v8H6zM10 10h8v8h-8z',
  'ocr-pdf': 'M4 6h4M4 18h4M4 10h2M16 6h4M16 18h4M18 10h2M8 10h8v4H8z',
  'flatten-pdf': 'M5 5h14v14H5zM9 9l6 6M15 9l-6 6',
  'pdf-to-pdfa': 'M6 4h12v16H6zM8 8h8M8 12h6M8 16h4',
  'pdf-to-markdown': 'M6 4h12v16H6zM8 8h8M8 11h8M8 14h6M8 17h4',
  'ai-summarizer': 'M4 5h16v6H4zM4 14h10v5H4z',
  'translate-pdf': 'M3 5h18M12 5v14M7 9l-2 6m10-6l-2 6M6 13h4M14 13h4',
  'compare-pdf': 'M4 6h6v4H4zM14 6h6v4h-6zM4 14h6v4H4zM14 14h6v4h-6z',
  'edit-pdf': 'M4 20h16M5 16l2.5-8L15 5l4 4-5 7.5L5 16zM13 7l4 4',
  'html-to-pdf': 'M5 4h14v6H5zM5 14h7v6H5z',
};

export function ToolIcon({ id, size = 22 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[id] ?? 'M6 4h12v16H6z'} />
    </svg>
  );
}
