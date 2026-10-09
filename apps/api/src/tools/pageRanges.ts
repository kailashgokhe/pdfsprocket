import { AppError } from '@pdfsprocket/core';

/** Parses "1-3,5,8-" into groups of 1-based page numbers. Returns [] on empty input. */
export function parsePageRanges(input: string, pageCount: number): number[][] {
  const groups: number[][] = [];
  const parts = input
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  for (const part of parts) {
    const match = /^(\d*)\s*-\s*(\d*)$/.exec(part) ?? /^(\d+)$/.exec(part);
    if (!match) {
      throw new AppError('VALIDATION_FAILED', `Invalid page range: "${part}". Use forms like 1-3, 5, or 8-.`);
    }

    if (match[0].includes('-')) {
      const rawStart = match[1] ?? '';
      const rawEnd = match[2] ?? '';
      const start = rawStart ? Number(rawStart) : 1;
      const end = rawEnd ? Number(rawEnd) : pageCount;
      if (start < 1 || end > pageCount || start > end) {
        throw new AppError('VALIDATION_FAILED', `Range "${part}" is outside 1-${pageCount}.`);
      }
      groups.push(range(start, end));
    } else {
      const page = Number(match[1]);
      if (page < 1 || page > pageCount) {
        throw new AppError('VALIDATION_FAILED', `Page ${page} is outside 1-${pageCount}.`);
      }
      groups.push([page]);
    }
  }

  return groups;
}

/** Flattens "1-3,5,8-" into a unique, ordered list of 1-based page numbers. */
export function parsePageList(input: string, pageCount: number): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const group of parsePageRanges(input, pageCount)) {
    for (const page of group) {
      if (!seen.has(page)) {
        seen.add(page);
        out.push(page);
      }
    }
  }
  return out;
}

/** Parses a full page order like "3,1,2" (each page exactly once) for reordering. */
export function parsePageOrder(input: string, pageCount: number): number[] {
  const parts = input
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'Provide a page order, for example "2,1,3".');
  }
  if (parts.length !== pageCount) {
    throw new AppError('VALIDATION_FAILED', `The order must list all ${pageCount} pages exactly once (you gave ${parts.length}).`);
  }

  const order: number[] = [];
  const seen = new Set<number>();
  for (const part of parts) {
    if (!/^\d+$/.test(part)) {
      throw new AppError('VALIDATION_FAILED', `"${part}" is not a page number. Use a comma-separated list like "2,1,3".`);
    }
    const page = Number(part);
    if (page < 1 || page > pageCount) {
      throw new AppError('VALIDATION_FAILED', `Page ${page} is outside 1-${pageCount}.`);
    }
    if (seen.has(page)) {
      throw new AppError('VALIDATION_FAILED', `Page ${page} appears more than once.`);
    }
    seen.add(page);
    order.push(page);
  }
  return order;
}

export function range(start: number, end: number): number[] {
  const out: number[] = [];
  for (let i = start; i <= end; i += 1) out.push(i);
  return out;
}
