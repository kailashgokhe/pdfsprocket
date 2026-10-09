import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { AppError } from '@pdfsprocket/core';
import type { ToolContext, UploadedFile } from '@pdfsprocket/core';
import { mergePdf, splitPdf, rotatePdf } from '../tools/index.js';
import { parsePageRanges } from '../tools/split.js';

async function makePdf(pages: number, label: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) {
    doc.addPage([595.28, 841.89]);
  }
  const bytes = await doc.save({ useObjectStreams: true });
  label;
  return bytes;
}

function upload(filename: string, bytes: Uint8Array): UploadedFile {
  return { fieldName: 'files', filename, contentType: 'application/pdf', bytes };
}

function ctx(toolId: string, files: UploadedFile[], options: Record<string, unknown> = {}): ToolContext {
  return {
    jobId: 'test-job',
    toolId,
    files,
    options,
    workspace: {
      dir: '/tmp',
      path: (...s: string[]) => s.join('/'),
      write: async () => '',
    },
  };
}

test('merge-pdf combines pages from both inputs', async () => {
  const a = upload('a.pdf', await makePdf(2, 'a'));
  const b = upload('b.pdf', await makePdf(3, 'b'));

  const result = await mergePdf.run(ctx('merge-pdf', [a, b]));
  const out = result.files[0];
  assert.ok(out);
  assert.equal(out.filename, 'a-merged.pdf');

  const reopened = await PDFDocument.load(out.bytes);
  assert.equal(reopened.getPageCount(), 5);
});

test('merge-pdf requires at least two files per its descriptor', () => {
  assert.equal(mergePdf.descriptor.minFiles, 2);
  assert.equal(mergePdf.descriptor.maxFiles, 20);
});

test('split-pdf with ranges produces one file per range', async () => {
  const source = upload('report.pdf', await makePdf(6, 'r'));
  const result = await splitPdf.run(ctx('split-pdf', [source], { mode: 'ranges', ranges: '1-3,4-6' }));

  assert.equal(result.files.length, 2);
  const first = await PDFDocument.load(result.files[0]!.bytes);
  const second = await PDFDocument.load(result.files[1]!.bytes);
  assert.equal(first.getPageCount(), 3);
  assert.equal(second.getPageCount(), 3);
  assert.equal(result.files[0]!.filename, 'report-part-01.pdf');
});

test('split-pdf every 2 pages chunks correctly', async () => {
  const source = upload('book.pdf', await makePdf(5, 'b'));
  const result = await splitPdf.run(ctx('split-pdf', [source], { mode: 'every', every: 2 }));

  assert.equal(result.files.length, 3);
  const counts = [];
  for (const file of result.files) {
    counts.push((await PDFDocument.load(file.bytes)).getPageCount());
  }
  assert.deepEqual(counts, [2, 2, 1]);
});

test('parsePageRanges rejects out-of-range and malformed input', () => {
  assert.throws(() => parsePageRanges('99', 5), (e) => e instanceof AppError && e.code === 'VALIDATION_FAILED');
  assert.throws(() => parsePageRanges('abc', 5), /Invalid page range/);
  assert.throws(() => parsePageRanges('5-2', 5), /outside 1-5/);
  assert.deepEqual(parsePageRanges('1, 3-4', 5), [[1], [3, 4]]);
  assert.deepEqual(parsePageRanges('2-', 3), [[2, 3]]);
});

test('rotate-pdf rotates all pages by default', async () => {
  const source = upload('scan.pdf', await makePdf(3, 's'));
  const result = await rotatePdf.run(ctx('rotate-pdf', [source], { angle: 90 }));

  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 3);
  assert.equal(out.getPage(0).getRotation().angle, 90);
});

test('rotate-pdf rotates only selected pages', async () => {
  const source = upload('mixed.pdf', await makePdf(4, 'm'));
  const result = await rotatePdf.run(ctx('rotate-pdf', [source], { angle: 270, pages: '2,4' }));

  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPage(0).getRotation().angle, 0);
  assert.equal(out.getPage(1).getRotation().angle, 270);
  assert.equal(out.getPage(2).getRotation().angle, 0);
  assert.equal(out.getPage(3).getRotation().angle, 270);
  assert.deepEqual(result.warnings, ['Rotated 2 of 4 pages.']);
});

test('non-PDF input is rejected with a clear message', async () => {
  const fake = upload('notes.txt', new Uint8Array([72, 101, 108, 108, 111]));
  await assert.rejects(() => mergePdf.run(ctx('merge-pdf', [fake, fake])), (e: unknown) => {
    assert.ok(e instanceof AppError);
    assert.equal(e.code, 'VALIDATION_FAILED');
    assert.match(e.message, /not a valid PDF/);
    return true;
  });
});
