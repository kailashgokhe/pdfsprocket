import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PDFDocument, StandardFonts, degrees } from 'pdf-lib';
import { AppError } from '@pdfsprocket/core';
import type { ToolContext, UploadedFile } from '@pdfsprocket/core';
import {
  mergePdf,
  splitPdf,
  rotatePdf,
  removePages,
  extractPages,
  organizePdf,
  pageNumbers,
  watermarkPdf,
  cropPdf,
  editPdf,
  flattenPdf,
  jpgToPdf,
  pngToPdf,
} from '../tools/index.js';
import { parsePageRanges } from '../tools/split.js';
import { parsePageList, parsePageOrder } from '../tools/pageRanges.js';
import { requireBinary, resolveBinary } from '../tools/bin/exec.js';
import { GHOSTSCRIPT } from '../tools/bin/bins.js';
import { compressPdf, protectPdf } from '../tools/index.js';
import { parseRegions } from '../tools/redact.js';
import { computeCenteredWatermark } from '../tools/watermark.js';
import { displayToUser } from '../tools/editPdf.js';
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
  const dir = mkdtempSync(join(tmpdir(), 'pdfsprocket-test-'));
  return {
    jobId: 'test-job',
    toolId,
    files,
    options,
    workspace: {
      dir,
      path: (...s: string[]) => join(dir, ...s),
      write: async (name: string, bytes: Uint8Array) => {
        const target = join(dir, name);
        writeFileSync(target, bytes);
        return target;
      },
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

test('remove-pages deletes the listed pages', async () => {
  const source = upload('doc.pdf', await makePdf(5, 'd'));
  const result = await removePages.run(ctx('remove-pages', [source], { pages: '2,4' }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 3);
  assert.match(result.warnings![0]!, /Removed 2 of 5/);
});

test('remove-pages refuses to delete every page', async () => {
  const source = upload('doc.pdf', await makePdf(2, 'd'));
  await assert.rejects(() => removePages.run(ctx('remove-pages', [source], { pages: '1-2' })), /At least one page/);
});

test('extract-pages keeps only the selected pages', async () => {
  const source = upload('doc.pdf', await makePdf(6, 'd'));
  const result = await extractPages.run(ctx('extract-pages', [source], { pages: '1,3,5' }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 3);
});

test('organize-pdf reorders pages', async () => {
  const source = upload('doc.pdf', await makePdf(3, 'd'));
  const result = await organizePdf.run(ctx('organize-pdf', [source], { order: '3,1,2' }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 3);
});

test('parsePageList flattens and dedupes ranges', () => {
  assert.deepEqual(parsePageList('1-3,2,5', 5), [1, 2, 3, 5]);
  assert.deepEqual(parsePageOrder('2,1,3', 3), [2, 1, 3]);
  assert.throws(() => parsePageOrder('1,1,3', 3), /more than once/);
  assert.throws(() => parsePageOrder('1,2', 3), /exactly once/);
});

test('page-numbers stamps every page without changing the count', async () => {
  const source = upload('doc.pdf', await makePdf(4, 'd'));
  const result = await pageNumbers.run(ctx('page-numbers', [source], { position: 'bottom-center', format: 'n', start: 1 }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 4);
  assert.match(result.warnings![0]!, /Added page numbers to 4/);
});

test('watermark-pdf keeps page count and reports', async () => {
  const source = upload('doc.pdf', await makePdf(2, 'd'));
  const result = await watermarkPdf.run(ctx('watermark-pdf', [source], { text: 'DRAFT', position: 'tile' }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 2);
});

test('watermark-pdf auto-fits long text and centres it on the page', async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const text = 'Rajesh Kumar Sharma - Personal Copy - Do Not Distribute';

  for (const [w, h] of [[595.28, 841.89], [841.89, 595.28], [300, 400]] as const) {
    const layout = computeCenteredWatermark(font, text, 72, w, h, -45);
    const xs = layout.corners.map((c) => c[0]);
    const ys = layout.corners.map((c) => c[1]);

    assert.ok(layout.size < 72, `expected auto-shrink on ${w}x${h}`);
    assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= w, `fits horizontally on ${w}x${h}`);
    assert.ok(Math.min(...ys) >= 0 && Math.max(...ys) <= h, `fits vertically on ${w}x${h}`);
    assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - w / 2) < 0.5, `centred horizontally on ${w}x${h}`);
    assert.ok(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - h / 2) < 0.5, `centred vertically on ${w}x${h}`);
  }
});

test('watermark-pdf keeps the requested size when the text already fits', async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const layout = computeCenteredWatermark(font, 'DRAFT', 48, 595.28, 841.89, -45);
  assert.equal(layout.size, 48);
});

test('crop-pdf narrows the crop box', async () => {
  const source = upload('doc.pdf', await makePdf(1, 'd'));
  const result = await cropPdf.run(ctx('crop-pdf', [source], { top: 10, bottom: 10, left: 10, right: 10 }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  const box = out.getPage(0).getCropBox();
  assert.ok(box.width < 595.28 && box.height < 841.89);
});

test('crop-pdf rejects empty margins', async () => {
  const source = upload('doc.pdf', await makePdf(1, 'd'));
  await assert.rejects(() => cropPdf.run(ctx('crop-pdf', [source], {})), /at least one crop margin/);
});

test('flatten-pdf reports when there are no form fields', async () => {
  const source = upload('doc.pdf', await makePdf(1, 'd'));
  const result = await flattenPdf.run(ctx('flatten-pdf', [source], {}));
  assert.match(result.warnings![0]!, /No form fields/);
});

test('png-to-pdf embeds an image into a PDF page', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const image = upload('pixel.png', new Uint8Array(png));
  const result = await pngToPdf.run(ctx('png-to-pdf', [image], { pageSize: 'a4' }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 1);
});

test('jpg-to-pdf rejects non-image input', async () => {
  const fake = upload('notes.txt', new Uint8Array([1, 2, 3, 4]));
  await assert.rejects(() => jpgToPdf.run(ctx('jpg-to-pdf', [fake], {})), /not a valid JPG or PNG/);
});

test('requireBinary throws TOOL_UNAVAILABLE for a missing binary', async () => {
  await assert.rejects(
    () => requireBinary(['sprocket-not-a-real-binary-xyz'], 'Demo'),
    (e: unknown) => e instanceof AppError && e.code === 'TOOL_UNAVAILABLE',
  );
});

test('resolveBinary returns null for a missing binary', async () => {
  assert.equal(await resolveBinary(['sprocket-not-a-real-binary-xyz']), null);
});

test('compress-pdf either succeeds or reports itself unavailable', async () => {
  const source = upload('doc.pdf', await makePdf(1, 'd'));
  try {
    const result = await compressPdf.run(ctx('compress-pdf', [source], { level: 'recommended' }));
    assert.ok(result.files.length >= 1);
  } catch (e) {
    assert.ok(e instanceof AppError);
    assert.equal(e.code, 'TOOL_UNAVAILABLE');
  }
});

test('compress-pdf shrinks a JPEG-only scan instead of returning it unchanged', async () => {
  const ghostscript = await resolveBinary(GHOSTSCRIPT);
  if (!ghostscript) return; // dependency not installed in this environment

  const sharp = (await import('sharp')).default;
  const doc = await PDFDocument.create();
  for (let p = 0; p < 2; p += 1) {
    const pixels = Buffer.alloc(900 * 1200 * 3);
    for (let i = 0; i < pixels.length; i += 1) pixels[i] = (i * 31 + p * 17) % 256;
    const jpeg = await sharp(pixels, { raw: { width: 900, height: 1200, channels: 3 } })
      .jpeg({ quality: 92 })
      .toBuffer();
    const image = await doc.embedJpg(jpeg);
    const page = doc.addPage([595.28, 841.89]);
    page.drawImage(image, { x: 40, y: 40, width: 515, height: 760 });
  }

  const source = upload('scan.pdf', await doc.save());
  const before = source.bytes.length;
  const result = await compressPdf.run(ctx('compress-pdf', [source], { level: 'recommended' }));

  assert.ok(result.files[0]!.bytes.length < before, 'expected the JPEG scan to shrink');
  assert.match(result.warnings![0]!, /Reduced size by \d+%/);
});

test('compress-pdf never returns a file larger than the upload', async () => {
  const ghostscript = await resolveBinary(GHOSTSCRIPT);
  if (!ghostscript) return;

  const source = upload('doc.pdf', await makePdf(1, 'd'));
  const before = source.bytes.length;
  const result = await compressPdf.run(ctx('compress-pdf', [source], { level: 'high' }));
  assert.ok(result.files[0]!.bytes.length <= before);
});

test('protect-pdf requires an owner password before touching binaries', async () => {
  const source = upload('doc.pdf', await makePdf(1, 'd'));
  await assert.rejects(() => protectPdf.run(ctx('protect-pdf', [source], {})), (e: unknown) => {
    // run() surfaces the raw schema error; the queue wraps it as AppError in production.
    assert.ok(e instanceof AppError || (e as { name?: string })?.name === 'ZodError');
    return true;
  });
});

test('parseRegions parses valid regions and rejects bad ones', () => {
  assert.deepEqual(parseRegions('10,20,30,5'), [{ x: 10, y: 20, w: 30, h: 5 }]);
  assert.equal(parseRegions('10,20,30,5;0,0,100,100').length, 2);
  assert.throws(() => parseRegions('10,20,30'), /Invalid region/);
  assert.throws(() => parseRegions('90,20,30,5'), /within 0-100/);
});

test('sign-pdf adds a signature without changing the page count', async () => {
  const source = upload('contract.pdf', await makePdf(2, 'c'));
  const { signPdf } = await import('../tools/index.js');
  const result = await signPdf.run(ctx('sign-pdf', [source], { signerName: 'Kailash Gokhe' }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 2);
  assert.match(result.warnings![0]!, /typed signature/);
});

test('ai-summarizer reports unavailable when AI/text extraction is not configured', async () => {
  const source = upload('doc.pdf', await makePdf(1, 'd'));
  const { aiSummarizer } = await import('../tools/index.js');
  await assert.rejects(() => aiSummarizer.run(ctx('ai-summarizer', [source], {})), (e: unknown) => {
    assert.ok(e instanceof AppError);
    assert.ok(['TOOL_UNAVAILABLE', 'VALIDATION_FAILED'].includes(e.code));
    return true;
  });
});

test('edit-pdf draws text and boxes while keeping the page count', async () => {
  const source = upload('report.pdf', await makePdf(2, 'e'));
  const edits = [
    { type: 'text', page: 0, x: 0.1, y: 0.1, text: 'Approved', fontSize: 18, bold: true, color: '#1f2937' },
    { type: 'highlight', page: 0, x: 0.1, y: 0.3, width: 0.4, height: 0.05 },
    { type: 'whiteout', page: 1, x: 0.2, y: 0.2, width: 0.3, height: 0.1 },
  ];
  const result = await editPdf.run(ctx('edit-pdf', [source], { edits }));
  const out = await PDFDocument.load(result.files[0]!.bytes);
  assert.equal(out.getPageCount(), 2);
  assert.match(result.files[0]!.filename, /-edited\.pdf$/);
  assert.match(result.warnings![0]!, /3 edit\(s\).*2 page/);
});

test('edit-pdf maps display coordinates through page rotation', async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([200, 100]);

  assert.deepEqual(displayToUser(page, 0, 0), { x: 0, y: 100 });
  assert.deepEqual(displayToUser(page, 1, 1), { x: 200, y: 0 });

  page.setRotation(degrees(90));
  assert.deepEqual(displayToUser(page, 0, 0), { x: 0, y: 0 });
  assert.deepEqual(displayToUser(page, 1, 0), { x: 0, y: 100 });

  page.setRotation(degrees(180));
  assert.deepEqual(displayToUser(page, 0, 0), { x: 200, y: 0 });
  assert.deepEqual(displayToUser(page, 1, 1), { x: 0, y: 100 });

  page.setRotation(degrees(270));
  assert.deepEqual(displayToUser(page, 0, 0), { x: 200, y: 100 });
  assert.deepEqual(displayToUser(page, 1, 0), { x: 200, y: 0 });
});

test('edit-pdf rejects edits that point past the last page', async () => {
  const source = upload('one.pdf', await makePdf(1, 'e'));
  await assert.rejects(
    () => editPdf.run(ctx('edit-pdf', [source], {
      edits: [{ type: 'text', page: 4, x: 0.1, y: 0.1, text: 'Nope' }],
    })),
    /only has 1 page/,
  );
});
