import { ToolRegistry } from '@pdfsprocket/core';
import { mergePdf } from './merge.js';
import { splitPdf } from './split.js';
import { rotatePdf } from './rotate.js';
import { removePages } from './removePages.js';
import { extractPages } from './extractPages.js';
import { organizePdf } from './organizePdf.js';
import { pageNumbers } from './pageNumbers.js';
import { watermarkPdf } from './watermark.js';
import { cropPdf } from './crop.js';
import { editPdf } from './editPdf.js';
import { makeImagesToPdfTool } from './imagesToPdf.js';
import { flattenPdf } from './flattenPdf.js';
import { compressPdf } from './compress.js';
import { repairPdf, protectPdf, unlockPdf } from './qpdf.js';
import { pdfToJpg } from './pdfToJpg.js';
import { pdfToPdfa } from './pdfToPdfa.js';
import { makeOfficeToPdfTool } from './officeToPdf.js';
import { ocrPdf } from './ocr.js';
import { htmlToPdf } from './htmlToPdf.js';
import { redactPdf } from './redact.js';
import { signPdf } from './sign.js';
import { aiSummarizer, translatePdf } from './ai.js';
import { pdfToMarkdown } from './pdfToMarkdown.js';
import { comparePdf } from './compare.js';
import { imageCompressor, imageResizer, jpgToPng, pngToJpg, passportPhotoMaker, signatureResizer } from './imageTools.js';

export const jpgToPdf = makeImagesToPdfTool('jpg-to-pdf');
export const pngToPdf = makeImagesToPdfTool('png-to-pdf');
export const wordToPdf = makeOfficeToPdfTool({ id: 'word-to-pdf', title: 'Word to PDF', summary: 'Convert Word documents (.doc, .docx) into clean PDFs.', extension: '.docx', accept: '.doc,.docx' });
export const excelToPdf = makeOfficeToPdfTool({ id: 'excel-to-pdf', title: 'Excel to PDF', summary: 'Convert spreadsheets (.xls, .xlsx) into PDF tables.', extension: '.xlsx', accept: '.xls,.xlsx,.csv,.ods' });
export const powerpointToPdf = makeOfficeToPdfTool({ id: 'powerpoint-to-pdf', title: 'PowerPoint to PDF', summary: 'Convert presentations (.ppt, .pptx) into PDF slides.', extension: '.pptx', accept: '.ppt,.pptx' });

const ALL = [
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
  jpgToPdf,
  pngToPdf,
  flattenPdf,
  compressPdf,
  repairPdf,
  protectPdf,
  unlockPdf,
  pdfToJpg,
  pdfToPdfa,
  wordToPdf,
  excelToPdf,
  powerpointToPdf,
  ocrPdf,
  htmlToPdf,
  redactPdf,
  signPdf,
  aiSummarizer,
  translatePdf,
  pdfToMarkdown,
  comparePdf,
  jpgToPng,
  pngToJpg,
  imageCompressor,
  imageResizer,
  passportPhotoMaker,
  signatureResizer,
];

export function buildRegistry(): ToolRegistry {
  const registry = new ToolRegistry();
  for (const tool of ALL) registry.register(tool);
  return registry;
}

export {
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
  compressPdf,
  repairPdf,
  protectPdf,
  unlockPdf,
  pdfToJpg,
  pdfToPdfa,
  ocrPdf,
  htmlToPdf,
  redactPdf,
  signPdf,
  aiSummarizer,
  translatePdf,
  pdfToMarkdown,
  comparePdf,
  jpgToPng,
  pngToJpg,
  imageCompressor,
  imageResizer,
  passportPhotoMaker,
  signatureResizer,
};