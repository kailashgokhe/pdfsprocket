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
import { makeImagesToPdfTool } from './imagesToPdf.js';
import { flattenPdf } from './flattenPdf.js';

export const jpgToPdf = makeImagesToPdfTool('jpg-to-pdf');
export const pngToPdf = makeImagesToPdfTool('png-to-pdf');

export function buildRegistry(): ToolRegistry {
  return new ToolRegistry()
    .register(mergePdf)
    .register(splitPdf)
    .register(rotatePdf)
    .register(removePages)
    .register(extractPages)
    .register(organizePdf)
    .register(pageNumbers)
    .register(watermarkPdf)
    .register(cropPdf)
    .register(jpgToPdf)
    .register(pngToPdf)
    .register(flattenPdf);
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
  flattenPdf,
};
