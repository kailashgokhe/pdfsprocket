import { metaFor } from './tools.ts';
import type { ToolSummary } from './api.ts';

export interface ToolContent {
  intro: string;
  sections?: { heading: string; body: string[] }[];
  steps: string[];
  faqs: { q: string; a: string }[];
  links?: { label: string; to: string }[];
  related: string[];
}

const CONTENT: Record<string, Omit<ToolContent, 'related'>> = {
  'merge-pdf': {
    intro: 'Merge PDF combines several documents into one continuous file, preserving the original page order and quality. It is ideal for assembling reports, scanned chapters or a set of invoices into a single attachment. Use it when you need to concatenate PDFs or combine PDF files into one.',
    steps: ['Add two or more PDF files.', 'Drag the list to set the order you want.', 'Press Merge and download the combined PDF.'],
    faqs: [
      { q: 'Is there a limit on how many files I can merge?', a: 'You can merge up to the per-job file limit shown on the tool. Larger sets can be processed in batches.' },
      { q: 'Will bookmarks and links survive?', a: 'Page content is preserved. Document-level bookmarks may be simplified in the merged output.' },
      { q: 'Is merging the same as concatenating PDFs?', a: 'Yes. Concatenating PDFs means joining files one after another into a single PDF, which is what this tool does.' },
    ],
  },
  'split-pdf': {
    intro: 'Split PDF separates a document into smaller files, either at chosen page ranges or automatically every few pages. It is the fastest way to break a big scan into chapters, separate pages in a PDF, or create individual documents.',
    steps: ['Add the PDF you want to split.', 'Choose page ranges or split every N pages.', 'Download the resulting files.'],
    faqs: [
      { q: 'How do I write page ranges?', a: 'Use commas and hyphens, for example 1-3,5,8-. An open range such as 8- means page 8 to the end.' },
      { q: 'Does splitting reduce quality?', a: 'No. Pages are copied into new files, so the original quality is retained.' },
      { q: 'Can I separate only specific pages?', a: 'Yes. Enter the page ranges you want, or use Extract Pages if you only need selected pages copied into one new PDF.' },
    ],
  },
  'rotate-pdf': {
    intro: 'Rotate PDF turns pages to the correct orientation in 90-degree steps. Use it to fix sideways scans or photos without re-exporting each page by hand. You can rotate all pages or just a single page.',
    steps: ['Upload your PDF.', 'Pick the rotation angle and which pages to rotate.', 'Download the corrected PDF.'],
    faqs: [
      { q: 'Can I rotate only some pages?', a: 'Yes. Leave the page field blank to rotate everything, or list specific pages.' },
      { q: 'Can I rotate a single page in a PDF?', a: 'Yes. Enter that page number in the pages field and choose the rotation angle.' },
      { q: 'Is rotation permanent?', a: 'The rotation is written into the output file, so every viewer shows the new orientation.' },
    ],
  },
  'remove-pages': {
    intro: 'Remove Pages deletes unwanted pages and keeps the remainder in a single PDF. Use it when you need to delete pages from a PDF, strip blank scans, remove cover sheets, or cut outdated sections.',
    steps: ['Add your PDF.', 'Enter the pages to delete.', 'Download the trimmed document.'],
    faqs: [
      { q: 'Can I restore a page later?', a: 'Keep the original file. The output is a new document without the removed pages.' },
      { q: 'What happens to page numbering?', a: 'Remaining pages close up in order, so the document is continuous.' },
      { q: 'Is this the same as deleting pages from a PDF?', a: 'Yes. Removing pages deletes the selected pages from the output PDF while keeping the rest.' },
    ],
  },
  'extract-pages': {
    intro: 'Extract Pages copies selected pages into a brand-new PDF while leaving the original untouched. It is the cleanest way to pull a single chapter or form out of a larger file.',
    steps: ['Upload the source PDF.', 'Enter the pages you want to keep.', 'Download the extracted document.'],
    faqs: [
      { q: 'How is this different from Split?', a: 'Extract produces a single new file from chosen pages, while Split can produce many files.' },
      { q: 'Is the original modified?', a: 'No. The original stays exactly as uploaded.' },
    ],
  },
  'organize-pdf': {
    intro: 'Organize PDF lets you reorder pages into any sequence. Rearrange a mixed scan, move a signature page to the end, or sort pages the way your reader expects.',
    steps: ['Add your PDF.', 'Enter the new page order.', 'Download the reordered PDF.'],
    faqs: [
      { q: 'Can I duplicate or drop pages?', a: 'Provide the order you want. Pages you leave out are omitted from the output.' },
      { q: 'Does the content change?', a: 'Only the order changes; page content is untouched.' },
    ],
  },
  'page-numbers': {
    intro: 'Add Page Numbers stamps sequential numbers onto every page with your chosen position and starting value. Perfect for contracts and long reports that need reliable references.',
    steps: ['Upload your PDF.', 'Choose position, format and start number.', 'Download the numbered PDF.'],
    faqs: [
      { q: 'Can numbering start at a value other than 1?', a: 'Yes. Set the start number to begin wherever you need.' },
      { q: 'Will it cover existing content?', a: 'You can position numbers so they sit in a margin and avoid important content.' },
    ],
  },
  'watermark-pdf': {
    intro: 'Watermark PDF overlays text such as "Confidential" or "Draft" across your pages with adjustable opacity and layout. It discourages unauthorised sharing and marks document status.',
    steps: ['Upload the PDF.', 'Type the watermark text and pick opacity and layout.', 'Download the watermarked file.'],
    faqs: [
      { q: 'Can I use a diagonal watermark?', a: 'Yes. Centred and tiled layouts are supported, including rotation.' },
      { q: 'Is the watermark editable after download?', a: 'It is drawn into the pages, so it cannot be removed with ordinary text edits.' },
    ],
  },
  'crop-pdf': {
    intro: 'Crop PDF trims margins from every page by a percentage of each edge. Use it to remove extra whitespace or scanner borders so pages look consistent.',
    steps: ['Upload your PDF.', 'Set the margin to trim on each edge.', 'Download the cropped PDF.'],
    faqs: [
      { q: 'Does cropping delete hidden content?', a: 'Cropping changes the visible page box. For secure removal of content, use Redact PDF.' },
      { q: 'Can I undo a crop?', a: 'Keep the original file; cropping produces a new document.' },
    ],
  },
  'edit-pdf': {
    intro: 'Edit PDF opens your document in a visual editor so you can place text, highlight passages or white out unwanted content directly on the page. It is ideal for filling in a name, correcting a printed mistake or marking up a draft before sharing.',
    steps: ['Upload the PDF you want to edit.', 'Pick Text, Highlight or Whiteout and click or drag on the page.', 'Adjust the selected item in the panel, then save and download.'],
    faqs: [
      { q: 'Does this change the original text?', a: 'No. Edits are drawn on top of the page, so the underlying content stays intact. Use Whiteout to cover something and place new Text over it.' },
      { q: 'Which characters can I type?', a: 'The built-in fonts cover Latin letters, numbers and common punctuation. Emoji and non-Latin scripts are skipped.' },
      { q: 'Can I edit several pages?', a: 'Yes. Add edits on any page, then save once to apply everything in a single PDF.' },
    ],
  },
  'jpg-to-pdf': {
    intro: 'Convert JPG to PDF turns one or more photos into a single tidy PDF. Great for sending receipts, IDs or photographed documents in a format everyone can open.',
    steps: ['Add one or more JPG images.', 'Arrange the order.', 'Download the combined PDF.'],
    faqs: [
      { q: 'Can I mix JPG and PNG?', a: 'Use PNG to PDF for PNG files, or convert them first with PNG to JPG.' },
      { q: 'Will image quality drop?', a: 'Images are embedded at their original resolution.' },
    ],
  },
  'png-to-pdf': {
    intro: 'Convert PNG to PDF packs screenshots and graphics into a single PDF document. Useful when you need a portable, printable file from image assets.',
    steps: ['Add your PNG images.', 'Reorder if needed.', 'Download the PDF.'],
    faqs: [
      { q: 'Are transparent areas handled?', a: 'Transparency is composited onto the page background so nothing disappears.' },
      { q: 'Can I combine with JPGs?', a: 'Convert everything to one format first, then build a single PDF.' },
    ],
  },
  'flatten-pdf': {
    intro: 'Flatten PDF bakes interactive form fields and annotations into the page so the document renders identically everywhere and cannot be edited by accident.',
    steps: ['Upload the PDF with forms or annotations.', 'Run the tool.', 'Download the flattened PDF.'],
    faqs: [
      { q: 'Can fields be filled after flattening?', a: 'No. Flattening is best applied once a form is final.' },
      { q: 'Do signatures remain visible?', a: 'Yes, they become part of the page content.' },
    ],
  },
  'compress-pdf': {
    intro:
      'Compress PDF shrinks a PDF for email, upload forms and the web while keeping the document readable. It re-encodes heavy images, removes redundant data and never returns a file larger than the original. No account or watermark is needed.',
    sections: [
      {
        heading: 'When a smaller PDF helps',
        body: [
          'Email providers and upload portals often cap attachments. Gmail allows up to 25 MB, Outlook commonly stops around 20 MB, and many job, visa and government portals accept only 2–5 MB. Compressing first avoids failed uploads and slow sharing.',
          'It is also useful for lecture notes, scanned contracts, brochures and image-heavy reports. Text-only PDFs are already compact, so the saving there is usually small.',
        ],
      },
      {
        heading: 'How compression works',
        body: [
          'Compression re-encodes embedded images, downsamples oversized photos and removes unused objects. Text and vector lines stay sharp; the biggest savings come from scans and photo-heavy pages.',
          'Choose Recommended for everyday email, Extreme for the smallest possible file, or High quality when print detail matters. If a file is already optimized, the tool keeps the original rather than making it larger.',
        ],
      },
      {
        heading: 'Get under 1 MB or 5 MB',
        body: [
          'There is no fixed guarantee: a 40-page scan may never fit under 1 MB without becoming unreadable. Start with Extreme, check the result, and if it is still too large, split the PDF into smaller sections and compress each part.',
          'For email, aim for 5–20 MB depending on the provider. For forms that demand 1–2 MB, reduce the page count or use a text-based PDF rather than a photo scan.',
        ],
      },
      {
        heading: 'Privacy and cleanup',
        body: [
          'Uploads are processed in an isolated workspace and deleted automatically within two hours. No account is required, and the output never carries a PDFSprocket watermark. Avoid uploading documents you are not allowed to share.',
        ],
      },
    ],
    steps: [
      'Upload a PDF, or drop it into the box.',
      'Pick Extreme, Recommended or High quality.',
      'Optionally rename the output file.',
      'Download the smaller PDF and check the result.',
    ],
    faqs: [
      { q: 'Is Compress PDF free?', a: 'Yes. The tool is free, needs no account and adds no watermark. Files are removed automatically after two hours.' },
      { q: 'Will compression reduce quality?', a: 'Text and vector lines stay sharp. Photos in scanned PDFs may lose some detail, especially at Extreme; choose High quality for print work.' },
      { q: 'Can I compress a PDF to under 1 MB?', a: 'Sometimes. It depends on page count and images. Try Extreme first; if the file is still too large, split it and compress each part.' },
      { q: 'Does it work on scanned PDFs?', a: 'Yes. Scanned and photo-heavy PDFs usually shrink the most because their images can be downsampled and re-encoded.' },
      { q: 'Why did my file not get smaller?', a: 'Some PDFs are already optimized or contain mostly text. In that case the output may be almost the same size; the tool never returns a larger file.' },
      { q: 'Can I compress a password-protected PDF?', a: 'Remove the password first with Unlock PDF, then compress the unlocked copy. Encrypted files cannot be processed directly.' },
      { q: 'How long are my files stored?', a: 'Uploads and results are deleted automatically within two hours. We do not keep permanent copies or require an account.' },
      { q: 'Which compression level should I choose?', a: 'Use Recommended for email and general sharing, Extreme for the smallest size, and High quality when images need to stay crisp.' },
    ],
    links: [
      { label: 'Compress a PDF for email', to: '/guides/compress-pdf-for-email' },
      { label: 'Compress a PDF under 1 MB', to: '/guides/compress-pdf-under-1mb' },
    ],
  },
  'repair-pdf': {
    intro: 'Repair PDF rebuilds a damaged or corrupt file and recovers as much content as possible. Use it when a PDF refuses to open or throws errors in your reader.',
    steps: ['Upload the damaged PDF.', 'Run the repair.', 'Download the recovered document.'],
    faqs: [
      { q: 'Can every file be repaired?', a: 'Most structural damage is recoverable, but severely truncated files may lose some pages.' },
      { q: 'Does it change the content?', a: 'No. It repairs structure only.' },
    ],
  },
  'protect-pdf': {
    intro: 'Protect PDF adds AES-256 password encryption and lets you control printing, copying and editing. Share sensitive documents knowing only intended readers can open them.',
    steps: ['Upload your PDF.', 'Set a password and permissions.', 'Download the protected PDF.'],
    faqs: [
      { q: 'What encryption is used?', a: 'Strong AES-256 encryption.' },
      { q: 'Can I remove the password later?', a: 'Yes, with Unlock PDF if you know the password.' },
    ],
  },
  'unlock-pdf': {
    intro: 'Unlock PDF removes password protection from a document you own so you can edit or print it freely. Use it only on files you have the right to modify.',
    steps: ['Upload the protected PDF.', 'Enter the current password.', 'Download the unlocked PDF.'],
    faqs: [
      { q: 'Do I need the password?', a: 'Yes. This tool removes protection; it does not crack passwords.' },
      { q: 'Is it legal to unlock any PDF?', a: 'Only unlock documents you own or are authorised to modify.' },
    ],
  },
  'pdf-to-jpg': {
    intro: 'PDF to JPG exports each page as a high-quality image. Handy for thumbnails, slide previews, or when you need to save a PDF as JPG for a platform that does not accept PDFs.',
    steps: ['Upload a PDF.', 'Set the image quality.', 'Download the JPG images.'],
    faqs: [
      { q: 'Do I get one image per page?', a: 'Yes, each page becomes its own JPG.' },
      { q: 'Can I control resolution?', a: 'Quality settings let you balance sharpness and file size.' },
      { q: 'Can I save a PDF as JPG?', a: 'Yes. Upload the PDF and this tool converts its pages into JPG images you can download.' },
    ],
  },
  'pdf-to-pdfa': {
    intro: 'PDF to PDF/A converts a document into the ISO archival profile for long-term preservation. Archives, libraries and regulators often require PDF/A.',
    steps: ['Upload your PDF.', 'Run the conversion.', 'Download the PDF/A file.'],
    faqs: [
      { q: 'What is PDF/A?', a: 'A restricted PDF profile designed to render identically for decades.' },
      { q: 'Will fonts be embedded?', a: 'The conversion embeds fonts and flattens non-archival features where possible.' },
    ],
  },
  'word-to-pdf': {
    intro: 'Word to PDF converts .doc and .docx files into clean, shareable PDFs that preserve your layout. Ideal for finalising documents before sending.',
    steps: ['Upload a Word document.', 'Start the conversion.', 'Download the PDF.'],
    faqs: [
      { q: 'Are complex layouts preserved?', a: 'Standard formatting is preserved; unusual fonts may substitute if not embedded.' },
      { q: 'Does this tool need extra software?', a: 'It relies on an office converter on the server and reports clearly if that is unavailable.' },
    ],
  },
  'excel-to-pdf': {
    intro: 'Excel to PDF converts spreadsheets into PDF tables and reports. Share figures in a fixed layout that will not reflow on another machine.',
    steps: ['Upload an .xls or .xlsx file.', 'Run the conversion.', 'Download the PDF.'],
    faqs: [
      { q: 'Are formulas recalculated?', a: 'Values are rendered as stored in the workbook.' },
      { q: 'What about large sheets?', a: 'Wide sheets may split across pages depending on content.' },
    ],
  },
  'powerpoint-to-pdf': {
    intro: 'PowerPoint to PDF converts presentations into slide-formatted PDFs. Perfect for handouts where you want every slide on its own page.',
    steps: ['Upload a .ppt or .pptx file.', 'Start the conversion.', 'Download the PDF slides.'],
    faqs: [
      { q: 'Will animations be included?', a: 'PDF is static, so slides appear in their final state.' },
      { q: 'Are speaker notes included?', a: 'Notes may be omitted depending on the converter; slides are always included.' },
    ],
  },
  'ocr-pdf': {
    intro: 'OCR PDF adds a searchable text layer to scanned documents so you can select, copy and search them like any digital file.',
    steps: ['Upload a scanned PDF.', 'Choose the document language.', 'Download the searchable PDF.'],
    faqs: [
      { q: 'Does OCR change the appearance?', a: 'No. The text layer sits invisibly behind the scan.' },
      { q: 'What languages are supported?', a: 'Common languages are available; accuracy is best on clear scans.' },
    ],
  },
  'html-to-pdf': {
    intro: 'HTML to PDF renders a web page or HTML snippet into a polished PDF document. Useful for archiving pages or turning markup into a printable report.',
    steps: ['Paste HTML or provide a file.', 'Run the render.', 'Download the PDF.'],
    faqs: [
      { q: 'Are external resources loaded?', a: 'Depending on configuration, styles and images may be fetched to render faithfully.' },
      { q: 'Can I set page size?', a: 'Common page size options are supported.' },
    ],
  },
  'redact-pdf': {
    intro: 'Redact PDF permanently removes sensitive content. Selected regions are flattened so the underlying text cannot be recovered, unlike a simple black box.',
    steps: ['Upload your PDF.', 'Mark the content to redact.', 'Download the redacted file.'],
    faqs: [
      { q: 'Is redaction reversible?', a: 'No. The content is removed, not just covered.' },
      { q: 'Do I need the text layer?', a: 'Redaction works on both scanned and digital PDFs.' },
    ],
  },
  'sign-pdf': {
    intro: 'Sign PDF adds a typed signature and optional date to a document you own. It is a quick way to finalise agreements without printing.',
    steps: ['Upload your PDF.', 'Type your signature and date.', 'Download the signed PDF.'],
    faqs: [
      { q: 'Is this a legal electronic signature?', a: 'A typed signature suits many everyday uses; check your local requirements for regulated documents.' },
      { q: 'Can I place the signature precisely?', a: 'Position options let you place it on the page.' },
    ],
  },
  'ai-summarizer': {
    intro: 'AI PDF Summarizer condenses a document into a short, readable summary exported as a PDF. Great for getting the gist of long reports quickly.',
    steps: ['Upload a text-based PDF.', 'Run the summariser.', 'Download the summary PDF.'],
    faqs: [
      { q: 'Does it work on scans?', a: 'It needs extractable text. Run OCR PDF first for scanned documents.' },
      { q: 'Is my document sent to a third party?', a: 'AI features use a configured provider. See the Privacy Policy for details.' },
    ],
  },
  'translate-pdf': {
    intro: 'Translate PDF converts a document\u2019s text into another language and exports a clean translated PDF. Bridges language gaps for reports and manuals.',
    steps: ['Upload a text-based PDF.', 'Pick the target language.', 'Download the translated PDF.'],
    faqs: [
      { q: 'Does it keep the layout?', a: 'It focuses on clean, readable text rather than exact original layout.' },
      { q: 'Which languages are available?', a: 'English, Hindi, Spanish, Portuguese, French, German and Arabic are supported.' },
    ],
  },
  'pdf-to-markdown': {
    intro: 'PDF to Markdown extracts text into a clean Markdown file for notes, wikis and documentation pipelines. Perfect for turning PDFs into editable content.',
    steps: ['Upload a text-based PDF.', 'Run the extraction.', 'Download the Markdown file.'],
    faqs: [
      { q: 'Are tables and headings kept?', a: 'Basic structure is inferred from the text; complex layouts may need light editing.' },
      { q: 'Does it handle scans?', a: 'It needs a text layer; use OCR PDF first for scanned files.' },
    ],
  },
  'compare-pdf': {
    intro: 'Compare PDF finds the textual differences between two versions and produces a change report. Ideal for reviewing edits in contracts or specifications.',
    steps: ['Upload the two PDFs to compare.', 'Run the comparison.', 'Download the change report.'],
    faqs: [
      { q: 'What kind of differences are detected?', a: 'Textual changes such as added or removed content are reported.' },
      { q: 'Does it compare images?', a: 'Comparison is text-based; visual-only changes may not appear.' },
    ],
  },
  'jpg-to-png': {
    intro: 'Convert JPG to PNG changes photos into the lossless PNG format. Useful when you need transparency support or want to avoid further JPEG artefacts.',
    steps: ['Add one or more JPG images.', 'Run the conversion.', 'Download the PNG files.'],
    faqs: [
      { q: 'Will PNG files be larger?', a: 'Often yes, because PNG is lossless. That is the trade-off for quality.' },
      { q: 'Is transparency added automatically?', a: 'Transparency is preserved if the source has it; JPG files do not.' },
    ],
  },
  'png-to-jpg': {
    intro: 'Convert PNG to JPG produces smaller files for the web and email. A good choice when transparency is not needed and file size matters.',
    steps: ['Add one or more PNG images.', 'Choose the quality.', 'Download the JPG files.'],
    faqs: [
      { q: 'What happens to transparency?', a: 'Transparent areas are filled, since JPG does not support transparency.' },
      { q: 'Can I control the file size?', a: 'Yes, the quality setting trades size against detail.' },
    ],
  },
  'image-compressor': {
    intro: 'Image Compressor reduces the weight of JPG and PNG files while keeping them visually sharp. Speed up web pages and fit photos into upload limits.',
    steps: ['Add your images.', 'Set the quality level.', 'Download the compressed images.'],
    faqs: [
      { q: 'How much smaller will they be?', a: 'Photos typically shrink significantly; the exact amount depends on the source.' },
      { q: 'Is the quality loss visible?', a: 'At moderate settings, most people cannot tell the difference.' },
    ],
  },
  'image-resizer': {
    intro: 'Image Resizer changes JPG and PNG dimensions to an exact size or a fitting rule. Prepare images for profiles, thumbnails or print without distortion.',
    steps: ['Add your images.', 'Enter width and height and choose a fit mode.', 'Download the resized images.'],
    faqs: [
      { q: 'How do I avoid stretching?', a: 'Use the Inside or Contain fit mode to keep the aspect ratio.' },
      { q: 'Can I enlarge images?', a: 'Yes, uncheck "Never enlarge" if you need to upscale.' },
    ],
  },
  'passport-photo-maker': {
    intro: 'Passport Photo Maker crops and sizes a photo to standard passport and visa dimensions, ready for printing or online submission.',
    steps: ['Upload a portrait photo.', 'Choose the photo size or set custom dimensions.', 'Download the passport photo.'],
    faqs: [
      { q: 'Which sizes are supported?', a: '35 x 45 mm, 1 x 1 in, 4 x 6 in and custom sizes are available.' },
      { q: 'Can I use any photo?', a: 'Use a clear, front-facing photo with even lighting for best results.' },
    ],
  },
  'signature-resizer': {
    intro: 'Signature Resizer crops and sizes a scanned signature to the dimensions forms usually require, in PNG or JPG.',
    steps: ['Upload a signature image.', 'Set the maximum width and height.', 'Download the resized signature.'],
    faqs: [
      { q: 'Should I use PNG or JPG?', a: 'Choose PNG when you want a transparent background.' },
      { q: 'Will it distort my signature?', a: 'The tool fits within your limits while preserving the aspect ratio.' },
    ],
  },
};

// One unique example and one honest limitation per tool. These are paired with
// real limits pulled from the tool descriptor, so thin pages gain useful depth
// without inventing features or promises.
const EXTRAS: Record<string, { example: string; note: string }> = {
  'merge-pdf': {
    example: 'Common uses include combining scanned chapters into one report, putting several invoices into a single attachment, or assembling signed pages that arrived as separate files.',
    note: 'The merged file keeps the page content and the order you choose. Document-level bookmarks and named destinations may be simplified, so check the outline if the original relied on them.',
  },
  'split-pdf': {
    example: 'Split a long scan into chapters, separate a batch of invoices, or pull out the pages that belong to one person before sharing.',
    note: 'Pages are copied into new files, so quality is unchanged. Choose “Every N pages” for even batches, or write ranges such as 1-3,5,8- for exact splits.',
  },
  'rotate-pdf': {
    example: 'Use it when a phone scan or a faxed page arrives sideways, or when only a few pages in a mixed document need turning.',
    note: 'Rotation is written into the output, so it stays fixed in every viewer. Set the page field to target only the pages that need it.',
  },
  'remove-pages': {
    example: 'Remove blank scans, duplicated cover sheets or outdated appendices before sending a document on.',
    note: 'The tool creates a new file; keep the original if you may need the removed pages later. Remaining pages close up in order.',
  },
  'extract-pages': {
    example: 'Pull a single signed page, a chapter, or a set of form pages into a clean PDF without carrying the rest of the document.',
    note: 'The original file is not changed. Use Split PDF instead when you need many separate output files.',
  },
  'organize-pdf': {
    example: 'Reorder a mixed scan so pages read in the right sequence, move a signature page to the end, or put a cover page first.',
    note: 'List every page you want to keep, once, in the desired order. Pages left out of the list are omitted from the output.',
  },
  'page-numbers': {
    example: 'Number contract pages, add page references to a long report, or stamp a starting number on a document that continues from another file.',
    note: 'You control position, format and starting number. Place numbers in a margin to avoid covering existing content.',
  },
  'watermark-pdf': {
    example: 'Mark drafts with “DRAFT”, add “CONFIDENTIAL” to internal reports, or stamp a review copy before sending it out.',
    note: 'The watermark is drawn into the page, so ordinary text editing will not remove it. Preview the opacity and layout before processing a large batch.',
  },
  'crop-pdf': {
    example: 'Trim dark scanner borders, remove uneven white margins, or make pages from different sources share a consistent visible area.',
    note: 'Cropping changes the visible page box; it does not securely delete hidden content. Use Redact PDF when content must be permanently removed.',
  },
  'edit-pdf': {
    example: 'Fill in a name on a form, correct a printed typo with a whiteout and new text, or highlight clauses in a draft before sharing.',
    note: 'Edits are drawn on top of the page, so the original text layer stays underneath. The built-in fonts cover Latin letters and common punctuation, not emoji or non-Latin scripts.',
  },
  'jpg-to-pdf': {
    example: 'Turn photographed receipts, ID pages or handwritten notes into one tidy PDF that is easy to email or print.',
    note: 'Images are embedded at their original resolution. Combine JPG and PNG files by converting them to one format first, or run separate jobs.',
  },
  'png-to-pdf': {
    example: 'Package screenshots, exported graphics or scanned diagrams into a single PDF for printing or submission.',
    note: 'Transparency is composited onto the page background so nothing disappears. Very large images can make the PDF bigger than the source files.',
  },
  'flatten-pdf': {
    example: 'Flatten a completed form so it cannot be edited, or bake annotations into the page before archiving a reviewed document.',
    note: 'Flattening is permanent for the output. Keep an editable copy if the form may need changes later.',
  },
  'compress-pdf': {
    example: 'Shrink a scanned report for email, meet a portal upload limit, or make a photo-heavy brochure faster to download.',
    note: 'Compression is most effective on scans and photo-heavy pages. Text-only PDFs may barely change, and the tool never returns a file larger than the original.',
  },
  'repair-pdf': {
    example: 'Try it when a PDF refuses to open, shows a damaged-file warning, or was copied incompletely from a drive or email.',
    note: 'Most structural damage can be rebuilt, but a severely truncated file may lose pages that were never present. Keep the original for comparison.',
  },
  'protect-pdf': {
    example: 'Add an open password to a bank statement, or restrict printing and copying when sharing a confidential report.',
    note: 'Use a password you can store safely; PDFSprocket cannot recover it. Permissions are enforced by PDF readers, not by this website.',
  },
  'unlock-pdf': {
    example: 'Remove protection from your own invoice, contract or export so you can edit, print or compress it.',
    note: 'You need the current password. The tool does not crack passwords, and you should only unlock files you own or are authorised to modify.',
  },
  'pdf-to-jpg': {
    example: 'Create thumbnails for a listing, preview pages in a slide deck, or share one page on a site that does not accept PDFs.',
    note: 'Each page becomes a separate JPG. Higher DPI and quality produce sharper images but larger files.',
  },
  'pdf-to-pdfa': {
    example: 'Prepare a document for long-term archiving, a library deposit, or a regulator that asks for PDF/A.',
    note: 'PDF/A restricts some features to keep the file renderable for decades. Check the required conformance level (PDF/A-1b or PDF/A-2b) before submitting.',
  },
  'word-to-pdf': {
    example: 'Finalise a CV, proposal or letter before emailing it, so the layout stays the same on every device.',
    note: 'Standard formatting is preserved. Unusual fonts may be substituted if they are not available to the converter, so check the first page after conversion.',
  },
  'excel-to-pdf': {
    example: 'Share a budget, timetable or invoice table in a fixed layout that will not reflow on another computer.',
    note: 'Values are rendered as stored in the workbook. Very wide sheets may split across pages; adjust print areas in the spreadsheet first if that matters.',
  },
  'powerpoint-to-pdf': {
    example: 'Create handouts, archive a presentation, or send slides to someone who does not have PowerPoint.',
    note: 'PDF is static, so slides appear in their final state without animations. Speaker notes may not be included depending on the converter.',
  },
  'ocr-pdf': {
    example: 'Make a scanned contract searchable, copy text out of an old report, or prepare a scan for translation or summarisation.',
    note: 'OCR adds an invisible text layer; the scan itself is unchanged. Accuracy depends on scan quality, language and page orientation.',
  },
  'html-to-pdf': {
    example: 'Archive a web page, turn an HTML invoice template into a PDF, or save a report built from markup.',
    note: 'Rendering depends on the HTML and any resources it references. This tool needs a browser engine on the server and stays unavailable when that dependency is missing.',
  },
  'redact-pdf': {
    example: 'Remove a bank account number, home address or client name before sharing a document, rather than covering it with a black box.',
    note: 'Redaction flattens the selected areas so the underlying text cannot be recovered. Always open the result and check that the sensitive content is gone.',
  },
  'sign-pdf': {
    example: 'Add a typed signature and date to a consent form, invoice or simple agreement without printing and scanning it.',
    note: 'A typed signature suits many everyday uses. Check local rules for regulated documents that may require a specific electronic signature standard.',
  },
  'ai-summarizer': {
    example: 'Get the key points of a long report, meeting pack or research paper without reading every page first.',
    note: 'The document must contain extractable text; run OCR first for scans. AI features depend on a configured provider and stay unavailable otherwise.',
  },
  'translate-pdf': {
    example: 'Turn a supplier manual, report or form into a language your reader understands while keeping a clean PDF output.',
    note: 'The result prioritises readable text over an exact copy of the original layout. Check names, numbers and technical terms after translation.',
  },
  'pdf-to-markdown': {
    example: 'Move PDF notes into a wiki, README or documentation pipeline where Markdown is easier to edit and version.',
    note: 'Basic headings and lists are inferred from the text. Complex tables, columns and scans may need light editing after extraction.',
  },
  'compare-pdf': {
    example: 'Review changes between two contract drafts, check a revised specification, or confirm what changed in a report.',
    note: 'Comparison is text-based. Visual-only changes, such as a moved image, may not appear in the report.',
  },
  'jpg-to-png': {
    example: 'Convert a photo to a lossless PNG before editing it further, or prepare an image for a tool that prefers PNG.',
    note: 'PNG files are often larger than the original JPG. Transparency is preserved only when the source already has it.',
  },
  'png-to-jpg': {
    example: 'Shrink a heavy PNG screenshot for email, or prepare an image for a site that requires JPG.',
    note: 'JPG does not support transparency, so transparent areas are filled. Lower quality settings reduce size but can add visible artefacts.',
  },
  'image-compressor': {
    example: 'Speed up a blog post, fit photos under an upload limit, or reduce a folder of images before sending it.',
    note: 'Photos usually shrink the most; simple graphics may change less. Check the result at full size if fine detail matters.',
  },
  'image-resizer': {
    example: 'Create profile images, thumbnails or uniformly sized product photos without cropping each one by hand.',
    note: 'Use Inside or Contain to keep the aspect ratio and avoid stretching. Enlarging beyond the original size cannot add real detail.',
  },
  'passport-photo-maker': {
    example: 'Prepare a photo for a passport, visa or ID application in a standard size, or print a copy at home.',
    note: 'Use a clear, front-facing photo with even lighting and a plain background. Check the specific size and background rules of the authority you are applying to.',
  },
  'signature-resizer': {
    example: 'Shrink a scanned signature to the size a form accepts, or prepare a clean PNG for a digital document.',
    note: 'The tool fits the image within your width and height limits while preserving its aspect ratio. Use PNG when you need a transparent background.',
  },
};

const FORMAT_LABEL: Record<string, string> = {
  PDF: 'PDF files',
  JPEG: 'JPG images',
  PNG: 'PNG images',
  Image: 'JPG and PNG images',
  Word: 'Word documents (.doc, .docx)',
  spreadsheet: 'spreadsheets (.xls, .xlsx, .csv, .ods)',
  PowerPoint: 'PowerPoint presentations (.ppt, .pptx)',
  HTML: 'HTML files (.html, .htm)',
};

const PRIVACY_PARAGRAPH =
  'Files are processed in an isolated workspace and deleted automatically after two hours. No account is required, and the output carries no PDFSprocket watermark. Avoid uploading material you are not allowed to share.';

function limitsParagraph(tool: ToolSummary, kindLabel: string): string {
  const perFile = Math.round(tool.limits.maxBytesPerFile / (1024 * 1024));
  const count = tool.limits.maxFiles === 1 ? 'one file' : `up to ${tool.limits.maxFiles} files`;
  const minimum = tool.limits.minFiles > 1 ? ` At least ${tool.limits.minFiles} files are required.` : '';
  const format = FORMAT_LABEL[kindLabel] ?? `${kindLabel} files`;
  return `${format}: ${count} per job, with a ${perFile} MB per-file limit.${minimum} The server also caps a whole job at 400 MB, and an oversized file is rejected with a clear message.`;
}

const FALLBACK_STEPS = (title: string): string[] => [
  `Upload your file to the ${title} tool.`,
  'Adjust the available options.',
  'Download the result.',
];

export function contentFor(tool: ToolSummary): ToolContent {
  const entry = CONTENT[tool.id];
  const meta = metaFor(tool);
  const extra = EXTRAS[tool.id];
  const base = entry ?? {
    intro: tool.summary,
    steps: FALLBACK_STEPS(tool.title),
    faqs: [] as { q: string; a: string }[],
  };
  const sections = [...(base.sections ?? [])];

  if (sections.length === 0) {
    sections.push({
      heading: `When ${tool.title} is useful`,
      body: [extra?.example ?? tool.summary],
    });
  }
  sections.push({
    heading: 'File types and limits',
    body: [limitsParagraph(tool, meta.kindLabel)],
  });
  sections.push({
    heading: 'Good to know',
    body: [extra?.note ?? base.intro],
  });
  if (sections.every((section) => section.heading !== 'Privacy and cleanup')) {
    sections.push({ heading: 'Privacy and file handling', body: [PRIVACY_PARAGRAPH] });
  }

  return { ...base, sections, related: [] };
}
