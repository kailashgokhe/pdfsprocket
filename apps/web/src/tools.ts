import type { ToolSummary } from './api.ts';

export type OptionField =
  | { kind: 'select'; name: string; label: string; options: { value: string; label: string }[]; default: string; help?: string }
  | { kind: 'text'; name: string; label: string; placeholder: string; default: string; help?: string }
  | { kind: 'number'; name: string; label: string; default: number; min: number; max: number; help?: string };

export interface ToolMeta {
  id: string;
  accent: string;
  accept: string;
  fields: OptionField[];
  toOptions(values: Record<string, string>): Record<string, unknown>;
}

const mergeMeta: ToolMeta = {
  id: 'merge-pdf',
  accent: '#e5322d',
  accept: 'application/pdf',
  fields: [
    { kind: 'text', name: 'filename', label: 'Output file name', placeholder: 'merged', default: '', help: 'Optional. ".pdf" is added automatically.' },
  ],
  toOptions: (values) => {
    const name = values.filename?.trim();
    return name ? { filename: name } : {};
  },
};

const splitMeta: ToolMeta = {
  id: 'split-pdf',
  accent: '#2563eb',
  accept: 'application/pdf',
  fields: [
    {
      kind: 'select',
      name: 'mode',
      label: 'Split mode',
      default: 'ranges',
      options: [
        { value: 'ranges', label: 'By page ranges' },
        { value: 'every', label: 'Every N pages' },
      ],
    },
    { kind: 'text', name: 'ranges', label: 'Ranges', placeholder: '1-3,5,8-', default: '', help: 'Comma-separated. Use "8-" for "page 8 to the end".' },
    { kind: 'number', name: 'every', label: 'Pages per file', default: 1, min: 1, max: 200, help: 'Used in "Every N pages" mode.' },
    { kind: 'text', name: 'filename', label: 'Output file name', placeholder: 'document', default: '', help: 'Optional base name for the parts.' },
  ],
  toOptions: (values) => {
    const options: Record<string, unknown> = { mode: values.mode ?? 'ranges' };
    if (options.mode === 'ranges') {
      const ranges = values.ranges?.trim();
      if (ranges) options.ranges = ranges;
    } else {
      const parsed = Number(values.every);
      options.every = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const name = values.filename?.trim();
    if (name) options.filename = name;
    return options;
  },
};

const rotateMeta: ToolMeta = {
  id: 'rotate-pdf',
  accent: '#0d9488',
  accept: 'application/pdf',
  fields: [
    {
      kind: 'select',
      name: 'angle',
      label: 'Rotation',
      default: '90',
      options: [
        { value: '90', label: '90° clockwise' },
        { value: '180', label: '180°' },
        { value: '270', label: '270° (90° counter-clockwise)' },
      ],
    },
    { kind: 'text', name: 'pages', label: 'Pages', placeholder: 'all', default: '', help: 'Leave empty to rotate every page. Or use "1,3,5-7".' },
    { kind: 'text', name: 'filename', label: 'Output file name', placeholder: 'rotated', default: '' },
  ],
  toOptions: (values) => {
    const options: Record<string, unknown> = { angle: Number(values.angle ?? '90') };
    const pages = values.pages?.trim();
    if (pages) options.pages = pages;
    const name = values.filename?.trim();
    if (name) options.filename = name;
    return options;
  },
};

const META: Record<string, ToolMeta> = {
  'merge-pdf': mergeMeta,
  'split-pdf': splitMeta,
  'rotate-pdf': rotateMeta,
};

export function metaFor(tool: ToolSummary): ToolMeta {
  return (
    META[tool.id] ?? {
      id: tool.id,
      accent: '#6b7280',
      accept: 'application/pdf',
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
