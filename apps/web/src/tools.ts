import type { ToolSummary } from './api.ts';

export type OptionField =
  | { kind: 'select'; name: string; label: string; options: { value: string; label: string }[]; default: string; help?: string; required?: boolean; visibleWhen?(values: Record<string, string>): boolean }
  | { kind: 'text'; name: string; label: string; placeholder: string; default: string; help?: string; required?: boolean; visibleWhen?(values: Record<string, string>): boolean }
  | { kind: 'textarea'; name: string; label: string; placeholder: string; default: string; help?: string; required?: boolean; visibleWhen?(values: Record<string, string>): boolean }
  | { kind: 'number'; name: string; label: string; default: number; min: number; max: number; step?: number; help?: string; required?: boolean; visibleWhen?(values: Record<string, string>): boolean }
  | { kind: 'checkbox'; name: string; label: string; default: boolean; help?: string; visibleWhen?(values: Record<string, string>): boolean; required?: boolean };

export interface ToolMeta {
  id: string;
  accent: string;
  accept: string;
  kindLabel: string;
  fields: OptionField[];
  toOptions(values: Record<string, string>): Record<string, unknown>;
}

const ACCENT: Record<string, string> = {
  organize: '#2563eb',
  optimize: '#7c3aed',
  'convert-to-pdf': '#0891b2',
  'convert-from-pdf': '#0d9488',
  edit: '#d97706',
  security: '#dc2626',
  ai: '#db2777',
};

const PDF = 'application/pdf';
const IMAGE = 'image/jpeg,image/png';
const FILL = 'fill';

const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const bool = (value: string | undefined): boolean => value === 'true';
const trimmed = (value: string | undefined): string | undefined => {
  const text = value?.trim();
  return text ? text : undefined;
};
const withFilename = (options: Record<string, unknown>, values: Record<string, string>) => {
  const name = trimmed(values.filename);
  if (name) options.filename = name;
  return options;
};

const filenameField = (placeholder = 'output'): OptionField => ({
  kind: 'text',
  name: 'filename',
  label: 'Output file name',
  placeholder,
  default: '',
  help: 'Optional.',
});

const pagesField = (placeholder: string, help: string): OptionField => ({
  kind: 'text',
  name: 'pages',
  label: 'Pages',
  placeholder,
  default: '',
  help,
  required: true,
});

function meta(id: string, category: keyof typeof ACCENT, accept: string, kindLabel: string, fields: OptionField[], toOptions: ToolMeta['toOptions']): ToolMeta {
  return { id, accent: ACCENT[category] ?? '#6b7280', accept, kindLabel, fields, toOptions };
}

const metas: ToolMeta[] = [
  meta('merge-pdf', 'organize', PDF, 'PDF',
    [filenameField('merged')],
    (v) => withFilename({}, v)),

  meta('split-pdf', 'organize', PDF, 'PDF',
    [
      { kind: 'select', name: 'mode', label: 'Split mode', default: 'ranges', options: [
        { value: 'ranges', label: 'By page ranges' },
        { value: 'every', label: 'Every N pages' },
      ] },
      { kind: 'text', name: 'ranges', label: 'Ranges', placeholder: '1-3,5,8-', default: '', help: 'Comma-separated. "8-" means page 8 to the end.', visibleWhen: (v) => v.mode === 'ranges' },
      { kind: 'number', name: 'every', label: 'Pages per file', default: 1, min: 1, max: 200, visibleWhen: (v) => v.mode === 'every' },
      filenameField('document'),
    ],
    (v) => {
      const options: Record<string, unknown> = { mode: v.mode ?? 'ranges' };
      if (options.mode === 'ranges') {
        const ranges = trimmed(v.ranges);
        if (ranges) options.ranges = ranges;
      } else {
        options.every = num(v.every, 1);
      }
      return withFilename(options, v);
    }),

  meta('rotate-pdf', 'edit', PDF, 'PDF',
    [
      { kind: 'select', name: 'angle', label: 'Rotation', default: '90', options: [
        { value: '90', label: '90° clockwise' },
        { value: '180', label: '180°' },
        { value: '270', label: '270° (counter-clockwise)' },
      ] },
      { kind: 'text', name: 'pages', label: 'Pages', placeholder: 'all', default: '', help: 'Leave empty to rotate every page. Or "1,3,5-7".' },
      filenameField('rotated'),
    ],
    (v) => {
      const options: Record<string, unknown> = { angle: num(v.angle, 90) };
      const pages = trimmed(v.pages);
      if (pages) options.pages = pages;
      return withFilename(options, v);
    }),

  meta('remove-pages', 'organize', PDF, 'PDF',
    [pagesField('2,4,6-8', 'Pages to delete, e.g. "2,4,6-8".'), filenameField('removed')],
    (v) => withFilename({ pages: v.pages }, v)),

  meta('extract-pages', 'organize', PDF, 'PDF',
    [pagesField('1,3,5-7', 'Pages to keep, e.g. "1,3,5-7".'), filenameField('extracted')],
    (v) => withFilename({ pages: v.pages }, v)),

  meta('organize-pdf', 'organize', PDF, 'PDF',
    [{ kind: 'text', name: 'order', label: 'New page order', placeholder: '3,1,2', default: '', help: 'List every page once in the order you want.', required: true }, filenameField('organized')],
    (v) => withFilename({ order: v.order }, v)),

  meta('page-numbers', 'edit', PDF, 'PDF',
    [
      { kind: 'select', name: 'position', label: 'Position', default: 'bottom-center', options: [
        { value: 'bottom-center', label: 'Bottom center' },
        { value: 'bottom-right', label: 'Bottom right' },
        { value: 'bottom-left', label: 'Bottom left' },
        { value: 'top-center', label: 'Top center' },
        { value: 'top-right', label: 'Top right' },
        { value: 'top-left', label: 'Top left' },
      ] },
      { kind: 'select', name: 'format', label: 'Format', default: 'n', options: [
        { value: 'n', label: '1, 2, 3…' },
        { value: 'n-of-total', label: '1 of N' },
      ] },
      { kind: 'number', name: 'start', label: 'Start at', default: 1, min: 0, max: 100000 },
      { kind: 'number', name: 'fontSize', label: 'Font size', default: 12, min: 6, max: 48 },
      { kind: 'number', name: 'margin', label: 'Margin (pt)', default: 32, min: 8, max: 120 },
      filenameField('numbered'),
    ],
    (v) => withFilename({ position: v.position, format: v.format, start: num(v.start, 1), fontSize: num(v.fontSize, 12), margin: num(v.margin, 32) }, v)),

  meta('watermark-pdf', 'edit', PDF, 'PDF',
    [
      { kind: 'text', name: 'text', label: 'Watermark text', placeholder: 'CONFIDENTIAL', default: '', required: true },
      { kind: 'select', name: 'position', label: 'Layout', default: 'center', options: [
        { value: 'center', label: 'Single, centered' },
        { value: 'tile', label: 'Tiled across the page' },
      ] },
      { kind: 'number', name: 'opacity', label: 'Opacity', default: 0.2, min: 0.05, max: 1, step: 0.05 },
      { kind: 'number', name: 'rotation', label: 'Rotation (°)', default: -45, min: -90, max: 90 },
      { kind: 'number', name: 'fontSize', label: 'Font size', default: 48, min: 8, max: 160 },
      { kind: 'text', name: 'color', label: 'Color', placeholder: '#e5322d', default: '#e5322d', help: 'Hex color, e.g. #ff0000.' },
      filenameField('watermarked'),
    ],
    (v) => withFilename({ text: v.text, position: v.position, opacity: num(v.opacity, 0.2), rotation: num(v.rotation, -45), fontSize: num(v.fontSize, 48), color: v.color || '#e5322d' }, v)),

  meta('crop-pdf', 'edit', PDF, 'PDF',
    [
      { kind: 'number', name: 'top', label: 'Top margin (%)', default: 0, min: 0, max: 80 },
      { kind: 'number', name: 'right', label: 'Right margin (%)', default: 0, min: 0, max: 80 },
      { kind: 'number', name: 'bottom', label: 'Bottom margin (%)', default: 0, min: 0, max: 80 },
      { kind: 'number', name: 'left', label: 'Left margin (%)', default: 0, min: 0, max: 80 },
      filenameField('cropped'),
    ],
    (v) => withFilename({ top: num(v.top, 0), right: num(v.right, 0), bottom: num(v.bottom, 0), left: num(v.left, 0) }, v)),

  // Edit PDF uses the visual editor in components/EditPdfEditor.tsx, which
  // builds its own options; there are no generic form fields here.
  meta('edit-pdf', 'edit', PDF, 'PDF', [], () => ({})),

  meta('jpg-to-pdf', 'convert-to-pdf', 'image/jpeg', 'JPEG',
    [
      { kind: 'select', name: 'pageSize', label: 'Page size', default: 'fit', options: [
        { value: 'fit', label: 'Fit to image' },
        { value: 'a4', label: 'A4' },
        { value: 'letter', label: 'Letter' },
      ] },
      { kind: 'select', name: 'orientation', label: 'Orientation', default: 'auto', options: [
        { value: 'auto', label: 'Automatic' },
        { value: 'portrait', label: 'Portrait' },
        { value: 'landscape', label: 'Landscape' },
      ] },
      { kind: 'number', name: 'margin', label: 'Margin (pt)', default: 24, min: 0, max: 120 },
      filenameField('images'),
    ],
    (v) => withFilename({ pageSize: v.pageSize, orientation: v.orientation, margin: num(v.margin, 24) }, v)),

  meta('png-to-pdf', 'convert-to-pdf', 'image/png', 'PNG',
    [
      { kind: 'select', name: 'pageSize', label: 'Page size', default: 'fit', options: [
        { value: 'fit', label: 'Fit to image' },
        { value: 'a4', label: 'A4' },
        { value: 'letter', label: 'Letter' },
      ] },
      { kind: 'select', name: 'orientation', label: 'Orientation', default: 'auto', options: [
        { value: 'auto', label: 'Auto' },
        { value: 'portrait', label: 'Portrait' },
        { value: 'landscape', label: 'Landscape' },
      ] },
      { kind: 'number', name: 'margin', label: 'Margin (pt)', default: 24, min: 0, max: 120 },
      filenameField('images'),
    ],
    (v) => withFilename({ pageSize: v.pageSize, orientation: v.orientation, margin: num(v.margin, 24) }, v)),

  meta('flatten-pdf', 'edit', PDF, 'PDF', [filenameField('flattened')], (v) => withFilename({}, v)),

  meta('compress-pdf', 'optimize', PDF, 'PDF',
    [
      { kind: 'select', name: 'level', label: 'Compression level', default: 'recommended', options: [
        { value: 'low', label: 'Extreme (smallest file)' },
        { value: 'recommended', label: 'Recommended (balanced)' },
        { value: 'high', label: 'High quality (larger)' },
      ] },
      filenameField('compressed'),
    ],
    (v) => withFilename({ level: v.level }, v)),

  meta('repair-pdf', 'optimize', PDF, 'PDF',
    [filenameField('repaired')],
    (v) => withFilename({}, v)),

  meta('protect-pdf', 'security', PDF, 'PDF',
    [
      { kind: 'text', name: 'userPassword', label: 'User password', placeholder: 'open password', default: '', help: 'Required to open the PDF. Leave empty for owner-only protection.' },
      { kind: 'text', name: 'ownerPassword', label: 'Owner password', placeholder: 'permissions password', default: '', help: 'Required to change permissions.', required: true },
      { kind: 'checkbox', name: 'allowPrinting', label: 'Allow printing', default: true },
      { kind: 'checkbox', name: 'allowCopying', label: 'Allow copying text', default: true },
      { kind: 'checkbox', name: 'allowModifying', label: 'Allow modifying', default: false },
      filenameField('protected'),
    ],
    (v) => withFilename({ userPassword: v.userPassword || undefined, ownerPassword: v.ownerPassword, allowPrinting: bool(v.allowPrinting), allowCopying: bool(v.allowCopying), allowModifying: bool(v.allowModifying) }, v)),

  meta('unlock-pdf', 'security', PDF, 'PDF',
    [
      { kind: 'text', name: 'password', label: 'Current password', placeholder: 'password to remove', default: '', help: 'Only use this on PDFs you own.' },
      filenameField('unlocked'),
    ],
    (v) => withFilename({ password: v.password || undefined }, v)),

  meta('redact-pdf', 'security', PDF, 'PDF',
    [
      { kind: 'textarea', name: 'regions', label: 'Areas to redact', placeholder: '10,20,30,5; 60,80,20,6', default: '', help: 'Each area is "x,y,w,h" as percentages of the page, separated by ";".', required: true },
      { kind: 'text', name: 'color', label: 'Box color', placeholder: '#000000', default: '#000000' },
      { kind: 'number', name: 'dpi', label: 'Flatten DPI', default: 200, min: 120, max: 300, help: 'Higher DPI means sharper but larger output.' },
      filenameField('redacted'),
    ],
    (v) => withFilename({ regions: v.regions, color: v.color || '#000000', dpi: num(v.dpi, 200) }, v)),

  meta('sign-pdf', 'security', PDF, 'PDF',
    [
      { kind: 'text', name: 'signerName', label: 'Signer name', placeholder: 'Your full name', default: '', required: true },
      { kind: 'select', name: 'page', label: 'Which page', default: 'last', options: [
        { value: 'last', label: 'Last page' },
        { value: 'first', label: 'First page' },
      ] },
      { kind: 'select', name: 'position', label: 'Position', default: 'bottom-right', options: [
        { value: 'bottom-right', label: 'Bottom right' },
        { value: 'bottom-left', label: 'Bottom left' },
        { value: 'top-right', label: 'Top right' },
        { value: 'top-left', label: 'Top left' },
      ] },
      { kind: 'checkbox', name: 'dateStamp', label: 'Include today’s date', default: true },
      { kind: 'number', name: 'fontSize', label: 'Font size', default: 16, min: 8, max: 40 },
      filenameField('signed'),
    ],
    (v) => withFilename({ signerName: v.signerName, page: v.page === 'first' ? 'first' : 'last', position: v.position, dateStamp: bool(v.dateStamp), fontSize: num(v.fontSize, 16) }, v)),

  meta('pdf-to-jpg', 'convert-from-pdf', PDF, 'PDF',
    [
      { kind: 'number', name: 'dpi', label: 'Resolution (DPI)', default: 150, min: 72, max: 400 },
      { kind: 'number', name: 'quality', label: 'JPEG quality', default: 90, min: 30, max: 100 },
      { kind: 'number', name: 'firstPage', label: 'First page', default: 1, min: 1, max: 100000 },
      { kind: 'number', name: 'lastPage', label: 'Last page', default: 1, min: 1, max: 100000, help: 'Set to a high number to include the rest.' },
      filenameField('page'),
    ],
    (v) => {
      const options: Record<string, unknown> = { dpi: num(v.dpi, 150), quality: num(v.quality, 90), firstPage: num(v.firstPage, 1) };
      const last = num(v.lastPage, 0);
      if (last >= 1) options.lastPage = last;
      return withFilename(options, v);
    }),

  meta('pdf-to-pdfa', 'convert-from-pdf', PDF, 'PDF',
    [
      { kind: 'select', name: 'conformance', label: 'PDF/A level', default: 'pdfa-2b', options: [
        { value: 'pdfa-2b', label: 'PDF/A-2b' },
        { value: 'pdfa-1b', label: 'PDF/A-1b' },
      ] },
      filenameField('pdfa'),
    ],
    (v) => withFilename({ conformance: v.conformance }, v)),

  meta('pdf-to-markdown', 'convert-from-pdf', PDF, 'PDF',
    [filenameField('notes')],
    (v) => withFilename({}, v)),

  meta('word-to-pdf', 'convert-to-pdf', '.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Word',
    [filenameField('document')],
    (v) => withFilename({}, v)),

  meta('excel-to-pdf', 'convert-to-pdf', '.xls,.xlsx,.csv,.ods', 'spreadsheet',
    [filenameField('spreadsheet')],
    (v) => withFilename({}, v)),

  meta('powerpoint-to-pdf', 'convert-to-pdf', '.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation', 'PowerPoint',
    [filenameField('slides')],
    (v) => withFilename({}, v)),

  meta('ocr-pdf', 'optimize', PDF, 'PDF',
    [
      { kind: 'select', name: 'language', label: 'Language', default: 'eng', options: [
        { value: 'eng', label: 'English' },
        { value: 'hin', label: 'Hindi' },
        { value: 'spa', label: 'Spanish' },
        { value: 'por', label: 'Portuguese' },
        { value: 'fra', label: 'French' },
        { value: 'deu', label: 'German' },
        { value: 'ara', label: 'Arabic' },
      ] },
      { kind: 'checkbox', name: 'deskew', label: 'Straighten skewed pages', default: true },
      filenameField('ocr'),
    ],
    (v) => withFilename({ language: v.language, deskew: bool(v.deskew) }, v)),

  meta('html-to-pdf', 'convert-to-pdf', '.html,.htm,text/html', 'HTML',
    [
      { kind: 'select', name: 'format', label: 'Page size', default: 'a4', options: [
        { value: 'a4', label: 'A4' },
        { value: 'letter', label: 'Letter' },
      ] },
      { kind: 'checkbox', name: 'landscape', label: 'Landscape', default: false },
      { kind: 'checkbox', name: 'printBackground', label: 'Print background colors', default: true },
      filenameField('page'),
    ],
    (v) => withFilename({ format: v.format, landscape: bool(v.landscape), printBackground: bool(v.printBackground) }, v)),

  meta('ai-summarizer', 'ai', PDF, 'PDF',
    [
      { kind: 'select', name: 'language', label: 'Summary language', default: 'English', options: [
        { value: 'English', label: 'English' },
        { value: 'Hindi', label: 'Hindi' },
        { value: 'Spanish', label: 'Spanish' },
        { value: 'Portuguese', label: 'Portuguese' },
        { value: 'French', label: 'French' },
      ] },
      { kind: 'select', name: 'detail', label: 'Detail', default: 'standard', options: [
        { value: 'brief', label: 'Brief' },
        { value: 'standard', label: 'Standard' },
        { value: 'detailed', label: 'Detailed' },
      ] },
      filenameField('summary'),
    ],
    (v) => withFilename({ language: v.language, detail: v.detail }, v)),

  meta('translate-pdf', 'ai', PDF, 'PDF',
    [
      { kind: 'select', name: 'targetLanguage', label: 'Translate into', default: 'English', options: [
        { value: 'English', label: 'English' },
        { value: 'Hindi', label: 'Hindi' },
        { value: 'Spanish', label: 'Spanish' },
        { value: 'Portuguese', label: 'Portuguese' },
        { value: 'French', label: 'French' },
        { value: 'German', label: 'German' },
        { value: 'Arabic', label: 'Arabic' },
      ] },
      filenameField('translated'),
    ],
    (v) => withFilename({ targetLanguage: v.targetLanguage }, v)),

  meta('compare-pdf', 'security', PDF, 'PDF',
    [],
    () => ({})),

  meta('jpg-to-png', 'convert-from-pdf', IMAGE, 'Image',
    [filenameField('image')],
    (v) => withFilename({}, v)),

  meta('png-to-jpg', 'convert-from-pdf', IMAGE, 'Image',
    [
      { kind: 'number', name: 'quality', label: 'JPG quality', default: 85, min: 10, max: 95 },
      filenameField('image'),
    ],
    (v) => withFilename({ quality: num(v.quality, 85) }, v)),

  meta('image-compressor', 'optimize', IMAGE, 'Image',
    [
      { kind: 'number', name: 'quality', label: 'Quality', default: 80, min: 10, max: 95, help: 'Lower means smaller files.' },
      filenameField('image'),
    ],
    (v) => withFilename({ quality: num(v.quality, 80) }, v)),

  meta('image-resizer', 'edit', IMAGE, 'Image',
    [
      { kind: 'number', name: 'width', label: 'Width (px)', default: 800, min: 1, max: 10000 },
      { kind: 'number', name: 'height', label: 'Height (px)', default: 800, min: 1, max: 10000 },
      { kind: 'select', name: 'fit', label: 'Fit', default: 'inside', options: [
        { value: 'inside', label: 'Inside (keep aspect)' },
        { value: 'cover', label: 'Cover (crop)' },
        { value: 'contain', label: 'Contain (letterbox)' },
        { value: 'fill', label: 'Fill (stretch)' },
        { value: 'outside', label: 'Outside' },
      ] },
      { kind: 'checkbox', name: 'withoutEnlargement', label: 'Never enlarge', default: true },
      filenameField('resized'),
    ],
    (v) => withFilename({ width: num(v.width, 800), height: num(v.height, 800), fit: v.fit ?? 'inside', withoutEnlargement: bool(v.withoutEnlargement) }, v)),

  meta('passport-photo-maker', 'edit', IMAGE, 'Image',
    [
      { kind: 'select', name: 'size', label: 'Photo size', default: '35x45mm', options: [
        { value: '35x45mm', label: '35 x 45 mm (passport)' },
        { value: '1x1', label: '1 x 1 in' },
        { value: '4x6in', label: '4 x 6 in' },
        { value: 'custom', label: 'Custom' },
      ] },
      { kind: 'number', name: 'width', label: 'Custom width (px)', default: 400, min: 10, max: 2000, visibleWhen: (v) => v.size === 'custom' },
      { kind: 'number', name: 'height', label: 'Custom height (px)', default: 400, min: 10, max: 2000, visibleWhen: (v) => v.size === 'custom' },
      filenameField('passport-photo'),
    ],
    (v) => withFilename({ size: v.size ?? '35x45mm', width: num(v.width, 400), height: num(v.height, 400) }, v)),

  meta('signature-resizer', 'edit', IMAGE, 'Image',
    [
      { kind: 'number', name: 'width', label: 'Max width (px)', default: 300, min: 10, max: 1000 },
      { kind: 'number', name: 'height', label: 'Max height (px)', default: 100, min: 10, max: 1000 },
      { kind: 'select', name: 'format', label: 'Output format', default: 'png', options: [
        { value: 'png', label: 'PNG (transparent)' },
        { value: 'jpg', label: 'JPG' },
      ] },
      filenameField('signature'),
    ],
    (v) => withFilename({ width: num(v.width, 300), height: num(v.height, 100), format: v.format ?? 'png' }, v)),
];

const META: Record<string, ToolMeta> = Object.fromEntries(metas.map((entry) => [entry.id, entry]));

export function metaFor(tool: ToolSummary): ToolMeta {
  return (
    META[tool.id] ?? {
      id: tool.id,
      accent: ACCENT[tool.category] ?? '#6b7280',
      accept: PDF,
      kindLabel: 'PDF',
      fields: [],
      toOptions: () => ({}),
    }
  );
}

export function defaultValues(meta: ToolMeta): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of meta.fields) {
    values[field.name] = String(field.default);
  }
  return values;
}

export function visibleFields(meta: ToolMeta, values: Record<string, string>): OptionField[] {
  return meta.fields.filter((field) => !field.visibleWhen || field.visibleWhen(values));
}

export function missingRequired(meta: ToolMeta, values: Record<string, string>): OptionField[] {
  void FILL;
  return visibleFields(meta, values).filter((field) => field.kind !== 'checkbox' && field.required && !values[field.name]?.trim());
}
