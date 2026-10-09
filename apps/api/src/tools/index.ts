import { ToolRegistry } from '@pdfsprocket/core';
import { mergePdf } from './merge.js';
import { splitPdf } from './split.js';
import { rotatePdf } from './rotate.js';

export function buildRegistry(): ToolRegistry {
  return new ToolRegistry()
    .register(mergePdf)
    .register(splitPdf)
    .register(rotatePdf);
}

export { mergePdf, splitPdf, rotatePdf };
