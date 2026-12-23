import { Link } from 'react-router';

function GuideBreadcrumb({ title }: { title: string }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li><Link to="/">Home</Link></li>
        <li aria-current="page">{title}</li>
      </ol>
    </nav>
  );
}

export function CompressPdfForEmailGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Compress PDF for Email" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>Compress PDF for Email: Get Under 5 MB</h1>
      <p>
        Email attachments fail for a simple reason: providers and workplace mail servers set size
        limits. A scanned report or a photo-heavy brochure can easily cross those limits, even when
        the document itself is only a few pages long. Compressing the PDF first is usually faster
        than uploading it to cloud storage and sending a link.
      </p>
      <p>
        Use <Link to="/compress-pdf">Compress PDF online free</Link> to reduce the file, then check
        the result before attaching it. The tool needs no account and adds no watermark.
      </p>

      <h2>Know the limit before you compress</h2>
      <p>
        Gmail accepts attachments up to 25 MB, while Outlook commonly stops around 20 MB. Many job,
        visa and government portals are stricter and accept only 2–5 MB. Corporate mail servers can
        be stricter still. If you are sending to a workplace address, aim well below the public
        limit so the message is not rejected on the receiving side.
      </p>

      <h2>Step-by-step</h2>
      <ol>
        <li>Open <Link to="/compress-pdf">Compress PDF</Link> and upload the file.</li>
        <li>Choose <strong>Recommended</strong> for a normal email attachment.</li>
        <li>Download the result and check the file size in your downloads folder.</li>
        <li>If it is still too large, run the output through Extreme or split the PDF first.</li>
      </ol>

      <h2>If the file is still too large</h2>
      <p>
        A long scan may not fit under 5 MB in one pass. Use <Link to="/split-pdf">Split PDF</Link> to
        divide it into chapters or page ranges, then compress each part separately. If the document
        contains pages you do not need to send, remove them first with{' '}
        <Link to="/remove-pages">Remove Pages</Link>. Sending three smaller files is often more
        reliable than forcing one huge attachment through a mail server.
      </p>

      <h2>Keep text readable</h2>
      <p>
        Compression mainly targets images. Text and vector lines usually stay sharp, but photos in
        a scanned PDF can lose detail at Extreme. For contracts, invoices and application forms,
        check the first and last page after compressing. If small print becomes blurry, go back to
        High quality and reduce the page count instead.
      </p>

      <h2>Privacy and cleanup</h2>
      <p>
        Uploads are processed in an isolated workspace and deleted automatically within two hours.
        No account is required, and the output never carries a PDFSprocket watermark. Avoid
        uploading documents you are not allowed to share.
      </p>
      <p>
        Need a strict size target? Read the guide to{' '}
        <Link to="/guides/compress-pdf-under-1mb">compress a PDF under 1 MB</Link>.
      </p>
    </article>
  );
}

export function CompressPdfUnder1MbGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Compress PDF Under 1 MB" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>Compress PDF Under 1 MB: What Works</h1>
      <p>
        One megabyte is a strict target. It is common on government forms, job portals and older
        upload systems, but it is not always possible without making the document hard to read. The
        result depends on how many pages you have and whether they are text or scanned images.
      </p>
      <p>
        Start with <Link to="/compress-pdf">Compress PDF online free</Link>, then use the steps below
        if the first result is still above 1 MB.
      </p>

      <h2>Why 1 MB is difficult</h2>
      <p>
        A text-based PDF stores letters and lines as data, so it is already small. A scanned PDF
        stores a photo of every page, and those images take far more space. A 30-page scan can
        easily be 10–30 MB before compression. Reducing that to 1 MB may require fewer pages, lower
        image resolution, or both.
      </p>

      <h2>Best sequence</h2>
      <ol>
        <li>Compress the original with the <strong>Extreme</strong> level.</li>
        <li>Check the size and open the first page to confirm it is still readable.</li>
        <li>If it is still too large, use <Link to="/split-pdf">Split PDF</Link> to create smaller sections.</li>
        <li>Remove blank or unnecessary pages with <Link to="/remove-pages">Remove Pages</Link>.</li>
        <li>Compress each smaller section again and keep the version that stays readable.</li>
      </ol>

      <h2>What not to do</h2>
      <p>
        Do not keep lowering quality until the text turns into grey blocks. A form that cannot be
        read is worse than a file that is slightly over the limit. Avoid taking screenshots of
        pages and rebuilding the PDF unless the recipient only needs an image; screenshots usually
        make the file larger and less accessible. If the PDF is password-protected, unlock your own
        copy first with <Link to="/unlock-pdf">Unlock PDF</Link>, then compress it.
      </p>

      <h2>Realistic expectations</h2>
      <p>
        Text-only PDFs often reach 1 MB without much effort. Scanned documents may need page
        reduction or a lower image quality setting. If the portal accepts 2 MB or 5 MB, use that
        limit instead of forcing 1 MB. For email, 5–20 MB is usually enough; see the guide to{' '}
        <Link to="/guides/compress-pdf-for-email">compress a PDF for email</Link>.
      </p>

      <h2>Privacy and cleanup</h2>
      <p>
        Uploads are processed in an isolated workspace and deleted automatically within two hours.
        No account is required, and the output never carries a PDFSprocket watermark. Avoid
        uploading documents you are not allowed to share.
      </p>
      <p>
        Ready to try? <Link to="/compress-pdf">Open Compress PDF</Link> and start with the Extreme
        level.
      </p>
    </article>
  );
}

export function MergePdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Merge PDF Files" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Merge PDF Files Into One Document</h1>
      <p>
        Merging PDFs is useful when you have several related files that should travel together: scanned
        chapters, invoices, signed pages, or photos saved as separate PDFs. Combining them into one file
        makes sharing and printing easier and keeps the reading order clear.
      </p>
      <p>
        Use <Link to="/merge-pdf">Merge PDF</Link> to combine files in your browser. No account is needed,
        and the files are deleted automatically after two hours.
      </p>

      <h2>Before you merge</h2>
      <ul>
        <li>Put files in the order you want them to appear.</li>
        <li>Check that each PDF opens correctly.</li>
        <li>Remove pages you do not need first with <Link to="/remove-pages">Remove Pages</Link>.</li>
        <li>If a scan is sideways, fix it with <Link to="/rotate-pdf">Rotate PDF</Link> before merging.</li>
      </ul>

      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/merge-pdf">Merge PDF</Link>.</li>
        <li>Upload two or more PDF files.</li>
        <li>Arrange them in the right order.</li>
        <li>Click the merge action and download the combined PDF.</li>
      </ol>

      <h2>Tips for clean results</h2>
      <p>
        Merging keeps page content and order, but very large files can be hard to email. If the final PDF
        is too big, run it through <Link to="/compress-pdf">Compress PDF</Link>. If you only need a few pages
        from a large document, use <Link to="/extract-pages">Extract Pages</Link> instead of merging the whole file.
      </p>

      <h2>Privacy</h2>
      <p>
        Uploaded files are processed in an isolated workspace and deleted automatically within two hours.
        Do not upload documents you are not allowed to share.
      </p>
    </article>
  );
}

export function SplitPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Split a PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Split a PDF Into Pages or Ranges</h1>
      <p>
        Splitting a PDF is the right move when a file is too long, when you only need to send part of it,
        or when a portal asks for one section at a time. Instead of re-scanning or screenshotting pages,
        you can split the original PDF and keep the quality.
      </p>
      <p>
        Use <Link to="/split-pdf">Split PDF</Link> to separate pages by range or into smaller files.
      </p>

      <h2>Common use cases</h2>
      <ul>
        <li>Send only the signed page of a contract.</li>
        <li>Break a large scan into chapters.</li>
        <li>Separate invoices that were scanned together.</li>
        <li>Reduce upload size by sending one section at a time.</li>
      </ul>

      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/split-pdf">Split PDF</Link> and upload your PDF.</li>
        <li>Choose the pages or ranges you want to keep.</li>
        <li>Run the split and download the result.</li>
        <li>Check the output file names/pages before sending.</li>
      </ol>

      <h2>Split vs extract</h2>
      <p>
        Use <Link to="/split-pdf">Split PDF</Link> when you want the document divided into parts. Use{' '}
        <Link to="/extract-pages">Extract Pages</Link> when you only need specific pages copied into a new PDF.
        If the remaining file still needs cleanup, <Link to="/organize-pdf">Organize PDF</Link> can reorder pages.
      </p>
    </article>
  );
}

export function JpgToPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="JPG to PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Convert JPG to PDF</h1>
      <p>
        Photos and scans often start as JPG images, but many forms and email workflows expect a PDF.
        Converting JPGs to PDF puts your images into a standard document format that is easier to print,
        share, and upload.
      </p>
      <p>
        Use <Link to="/jpg-to-pdf">JPG to PDF</Link> to combine one or more images into a single PDF.
      </p>

      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/jpg-to-pdf">JPG to PDF</Link>.</li>
        <li>Upload your JPG images in the order you want.</li>
        <li>Convert and download the PDF.</li>
        <li>Open the result to confirm page order and readability.</li>
      </ol>

      <h2>Tips</h2>
      <ul>
        <li>Crop or rotate images before converting if they are sideways.</li>
        <li>For scanned paperwork, make sure text is sharp and well lit.</li>
        <li>If the PDF is too large for email, use <Link to="/compress-pdf">Compress PDF</Link>.</li>
        <li>If you need editable/searchable text from a scan, use <Link to="/ocr-pdf">OCR PDF</Link> after conversion.</li>
      </ul>

      <h2>Privacy</h2>
      <p>
        Files are processed in an isolated workspace and deleted automatically within two hours. No account
        is required.
      </p>
    </article>
  );
}

export function PdfToJpgGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Convert PDF to JPG" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Convert PDF to JPG</h1>
      <p>
        Converting a PDF to JPG is useful when you need an image for a website, chat app, slide, or a
        form that accepts pictures but not PDFs. Each PDF page can be turned into a JPG image you can
        preview and share easily.
      </p>
      <p>Use <Link to="/pdf-to-jpg">PDF to JPG</Link> to export PDF pages as images.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/pdf-to-jpg">PDF to JPG</Link> and upload your PDF.</li>
        <li>Convert the pages.</li>
        <li>Download the JPG output and check image clarity.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>For small text, use a higher-quality source PDF when possible.</li>
        <li>If you only need one page, extract it first with <Link to="/extract-pages">Extract Pages</Link>.</li>
        <li>To go the other way, use <Link to="/jpg-to-pdf">JPG to PDF</Link>.</li>
      </ul>
    </article>
  );
}

export function RotatePdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Rotate PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Rotate PDF Pages</h1>
      <p>
        Scanned PDFs often come out sideways or upside down. If you need to rotate a PDF, flip a page,
        or turn pages left or right, you can fix the reading direction before you print, share, or
        merge the file with other documents.
      </p>
      <p>Use <Link to="/rotate-pdf">Rotate PDF</Link> to rotate PDF pages online.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/rotate-pdf">Rotate PDF</Link>.</li>
        <li>Upload the PDF.</li>
        <li>Choose the rotation direction and the pages you need to rotate.</li>
        <li>Download and check the result.</li>
      </ol>
      <h2>Good to know</h2>
      <p>
        You can rotate all pages or just a single page. If only some pages are wrong, rotate after checking
        page order. You can also <Link to="/organize-pdf">organize pages</Link> or <Link to="/merge-pdf">merge PDFs</Link> after fixing rotation.
      </p>
    </article>
  );
}

export function ProtectPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Protect a PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Password Protect a PDF</h1>
      <p>
        Password protection can help when you need to share a PDF and want to reduce casual access.
        It is useful for invoices, forms, or documents sent over email, but it is not a replacement
        for careful sharing.
      </p>
      <p>Use <Link to="/protect-pdf">Protect PDF</Link> to add a password.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/protect-pdf">Protect PDF</Link>.</li>
        <li>Upload your PDF.</li>
        <li>Set a strong password you can share safely.</li>
        <li>Download the protected file and test it.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>Keep a backup of the original file.</li>
        <li>Share the password through a different channel than the file.</li>
        <li>If you need to remove a password later, use <Link to="/unlock-pdf">Unlock PDF</Link> (only for files you own/have rights to).</li>
      </ul>
    </article>
  );
}

export function UnlockPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Unlock a PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Unlock a PDF</h1>
      <p>
        If you have a PDF you own but it is password-protected or restricted, unlocking it can make
        editing, printing, or combining easier. Only unlock files you have permission to use.
      </p>
      <p>Use <Link to="/unlock-pdf">Unlock PDF</Link> to remove restrictions when you have the right to do so.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/unlock-pdf">Unlock PDF</Link>.</li>
        <li>Upload the PDF.</li>
        <li>Provide the password if required.</li>
        <li>Download the unlocked copy.</li>
      </ol>
      <h2>Important</h2>
      <p>
        Do not use unlock tools for documents you do not own or are not authorized to modify. For adding protection instead, use <Link to="/protect-pdf">Protect PDF</Link>.
      </p>
    </article>
  );
}

export function RemovePagesGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Remove PDF Pages" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Remove Pages From a PDF</h1>
      <p>
        Sometimes a PDF contains extra pages: blank scans, cover pages, duplicates, or pages you do not
        want to share. Removing them keeps the document clean and can reduce file size.
      </p>
      <p>Use <Link to="/remove-pages">Remove Pages</Link> to delete unwanted pages.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/remove-pages">Remove Pages</Link>.</li>
        <li>Upload the PDF.</li>
        <li>Select the pages to remove.</li>
        <li>Download the cleaned PDF.</li>
      </ol>
      <h2>Related tools</h2>
      <p>
        Need to keep only certain pages? Use <Link to="/extract-pages">Extract Pages</Link>. Need to reorder? Use <Link to="/organize-pdf">Organize PDF</Link>.
      </p>
    </article>
  );
}
export function WordToPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Word to PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Convert Word to PDF</h1>
      <p>
        Converting a Word document to PDF keeps the layout consistent when you share it. PDFs are easier
        to open on different devices and are commonly required for job applications, forms, and reports.
      </p>
      <p>Use <Link to="/word-to-pdf">Word to PDF</Link> to convert DOC/DOCX files.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/word-to-pdf">Word to PDF</Link>.</li>
        <li>Upload your Word file.</li>
        <li>Convert and download the PDF.</li>
        <li>Review fonts, spacing, and page breaks.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>Use common fonts for the most predictable layout.</li>
        <li>If the file is large, compress after conversion with <Link to="/compress-pdf">Compress PDF</Link>.</li>
        <li>If you need to combine the converted file with others, use <Link to="/merge-pdf">Merge PDF</Link>.</li>
      </ul>
    </article>
  );
}

export function SignPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Sign a PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Sign a PDF Online</h1>
      <p>
        Signing a PDF lets you return forms and agreements without printing. You can add a signature to
        the document and download the signed copy for email or upload.
      </p>
      <p>Use <Link to="/sign-pdf">Sign PDF</Link> to add your signature.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/sign-pdf">Sign PDF</Link>.</li>
        <li>Upload the PDF.</li>
        <li>Place your signature where needed.</li>
        <li>Download the signed PDF and verify it looks correct.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>Check the signature placement before sending.</li>
        <li>Keep an unsigned copy for your records.</li>
        <li>If the file is too big to email, use <Link to="/compress-pdf">Compress PDF</Link>.</li>
      </ul>
    </article>
  );
}

export function OrganizePdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Organize PDF Pages" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Organize PDF Pages</h1>
      <p>
        Organizing a PDF means putting pages in the right order before you share it. This is helpful for
        scanned documents, reports assembled from multiple sources, or files with pages out of sequence.
      </p>
      <p>Use <Link to="/organize-pdf">Organize PDF</Link> to reorder pages.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/organize-pdf">Organize PDF</Link>.</li>
        <li>Upload your PDF.</li>
        <li>Reorder pages into the correct sequence.</li>
        <li>Download and review the final document.</li>
      </ol>
      <h2>Related tools</h2>
      <p>
        You can also <Link to="/remove-pages">remove pages</Link>, <Link to="/rotate-pdf">rotate pages</Link>, or <Link to="/merge-pdf">merge PDFs</Link> depending on what the document needs.
      </p>
    </article>
  );
}

export function WatermarkPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Watermark a PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Add a Watermark to a PDF</h1>
      <p>
        A watermark can label a document as Draft, Confidential, or Copy. It helps set expectations when
        sharing previews or internal documents.
      </p>
      <p>Use <Link to="/watermark-pdf">Watermark PDF</Link> to add text over pages.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/watermark-pdf">Watermark PDF</Link>.</li>
        <li>Upload the PDF.</li>
        <li>Enter watermark text and settings.</li>
        <li>Download and confirm readability.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>Keep watermark opacity low enough that content stays readable.</li>
        <li>Use clear labels like “DRAFT” or “CONFIDENTIAL”.</li>
        <li>For stronger access control, consider <Link to="/protect-pdf">password protection</Link>.</li>
      </ul>
    </article>
  );
}

export function ExcelToPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Excel to PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Convert Excel to PDF</h1>
      <p>
        Converting an Excel spreadsheet to PDF makes it easier to share a fixed version of your table or
        report. The recipient can view it without changing cells or needing Excel.
      </p>
      <p>Use <Link to="/excel-to-pdf">Excel to PDF</Link> to convert spreadsheets.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/excel-to-pdf">Excel to PDF</Link>.</li>
        <li>Upload your Excel file.</li>
        <li>Convert and download the PDF.</li>
        <li>Check column widths and page breaks.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>Set print area and page layout in Excel before converting for best results.</li>
        <li>If the PDF is large, use <Link to="/compress-pdf">Compress PDF</Link>.</li>
        <li>If you need to combine multiple sheets or files, use <Link to="/merge-pdf">Merge PDF</Link> after conversion.</li>
      </ul>
    </article>
  );
}

export function PptToPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="PowerPoint to PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Convert PowerPoint to PDF</h1>
      <p>
        Saving a PowerPoint as PDF makes it easy to share slides without layout shifts or missing fonts.
        It is a common format for handouts, lecture notes, and proposals.
      </p>
      <p>Use <Link to="/powerpoint-to-pdf">PowerPoint to PDF</Link> to convert presentations.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/powerpoint-to-pdf">PowerPoint to PDF</Link>.</li>
        <li>Upload your PPT/PPTX file.</li>
        <li>Convert and download the PDF.</li>
        <li>Check slide order and visuals.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>Review slide size before converting.</li>
        <li>Compress the final PDF if you need to email it with <Link to="/compress-pdf">Compress PDF</Link>.</li>
        <li>To combine with other documents, use <Link to="/merge-pdf">Merge PDF</Link>.</li>
      </ul>
    </article>
  );
}

export function RepairPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Repair a PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Repair a Damaged PDF</h1>
      <p>
        A PDF may fail to open because of an incomplete download, transfer error, or file corruption.
        Repairing can recover the structure so the document opens again.
      </p>
      <p>Use <Link to="/repair-pdf">Repair PDF</Link> to attempt recovery.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/repair-pdf">Repair PDF</Link>.</li>
        <li>Upload the damaged PDF.</li>
        <li>Run repair and download the result.</li>
        <li>Open the repaired file and verify important pages.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>Keep the original file as a backup.</li>
        <li>If repair fails, try downloading the file again from the source.</li>
        <li>After repair, consider <Link to="/compress-pdf">compressing</Link> or <Link to="/flatten-pdf">flattening</Link> for sharing.</li>
      </ul>
    </article>
  );
}

export function ConcatenatePdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Concatenate PDFs" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Concatenate PDFs (Combine Files)</h1>
      <p>
        Concatenating PDFs means joining two or more PDF files into one document, one after another.
        It is the same idea as merging PDFs: you keep the pages in order and get a single file that is
        easier to share, print, or archive.
      </p>
      <p>
        Use <Link to="/merge-pdf">Merge PDF</Link> to concatenate PDF files online. No account is required.
      </p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/merge-pdf">Merge PDF</Link>.</li>
        <li>Add the PDF files you want to concatenate.</li>
        <li>Arrange them in the correct order.</li>
        <li>Merge and download the combined PDF.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>Check page order before downloading.</li>
        <li>If the final file is too large, use <Link to="/compress-pdf">Compress PDF</Link>.</li>
        <li>To remove unwanted pages first, use <Link to="/remove-pages">Remove Pages</Link>.</li>
      </ul>
    </article>
  );
}

export function SeparatePdfPagesGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Separate PDF Pages" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Separate Pages in a PDF</h1>
      <p>
        If you need to separate pages in a PDF, you can split the document into smaller files or extract
        only the pages you need. This is useful when a scanned file contains multiple documents, or when
        you need to send just one page.
      </p>
      <p>
        Use <Link to="/split-pdf">Split PDF</Link> to separate pages by range, or <Link to="/extract-pages">Extract Pages</Link> to pull out selected pages.
      </p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/split-pdf">Split PDF</Link>.</li>
        <li>Upload the PDF.</li>
        <li>Choose the page ranges or split option.</li>
        <li>Download the separated files.</li>
      </ol>
      <h2>Which tool to use</h2>
      <ul>
        <li><strong>Split PDF:</strong> divide a document into multiple parts.</li>
        <li><strong>Extract Pages:</strong> copy selected pages into one new PDF.</li>
        <li><strong>Remove Pages:</strong> delete pages you do not want.</li>
      </ul>
    </article>
  );
}

export function RedactPdfGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Redact a PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Redact a PDF and Save a Redacted Copy</h1>
      <p>
        Redacting a PDF means removing sensitive information before sharing it. A proper redaction should
        not be just a black box placed on top of text; the underlying content should be removed from the
        redacted copy.
      </p>
      <p>
        Use <Link to="/redact-pdf">Redact PDF</Link> to mark areas to redact and download the redacted file.
        After downloading, open the result and confirm the sensitive content is gone.
      </p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/redact-pdf">Redact PDF</Link>.</li>
        <li>Upload the PDF.</li>
        <li>Mark the text or areas you want to redact.</li>
        <li>Apply redaction and download the redacted copy.</li>
        <li>Check the saved file to make sure the content cannot be found.</li>
      </ol>
      <h2>Important</h2>
      <ul>
        <li>Always verify the final PDF before sharing.</li>
        <li>Keep an original copy in a safe place if you need it.</li>
        <li>Do not rely on simple drawing/covering for sensitive data; use redaction.</li>
      </ul>
    </article>
  );
}

export function DeletePdfPagesGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Delete Pages from a PDF" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Delete Pages From a PDF</h1>
      <p>
        If you need to delete pages from a PDF, you can remove unwanted, blank, or extra pages and
        download a clean document. This is useful for scanned files, forms with extra sheets, or
        documents that contain pages you do not want to share.
      </p>
      <p>Use <Link to="/remove-pages">Remove Pages</Link> to delete PDF pages online.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/remove-pages">Remove Pages</Link>.</li>
        <li>Upload your PDF.</li>
        <li>Select the pages you want to delete.</li>
        <li>Download the updated PDF and check the result.</li>
      </ol>
      <h2>Delete vs extract</h2>
      <ul>
        <li><strong>Delete pages:</strong> remove unwanted pages and keep the rest.</li>
        <li><strong>Extract pages:</strong> keep only selected pages in a new PDF.</li>
        <li><strong>Split PDF:</strong> separate a document into multiple files.</li>
      </ul>
    </article>
  );
}

export function SavePdfAsJpgGuide() {
  return (
    <article className="tool-content guide" data-reveal>
      <GuideBreadcrumb title="Save PDF as JPG" />
      <p className="guide__eyebrow">PDF guide</p>
      <h1>How to Save a PDF as JPG</h1>
      <p>
        Saving a PDF as JPG converts each page into an image. This is helpful when you need to share a
        page in chat, upload an image to a form, or use a PDF page in a presentation.
      </p>
      <p>Use <Link to="/pdf-to-jpg">PDF to JPG</Link> to convert PDF pages to JPG images.</p>
      <h2>Steps</h2>
      <ol>
        <li>Open <Link to="/pdf-to-jpg">PDF to JPG</Link>.</li>
        <li>Upload your PDF.</li>
        <li>Convert the pages.</li>
        <li>Download the JPG images and check quality.</li>
      </ol>
      <h2>Tips</h2>
      <ul>
        <li>If you need only one page, extract it first with <Link to="/extract-pages">Extract Pages</Link>.</li>
        <li>For better readability, start with a clear, high-quality PDF.</li>
        <li>To turn images back into a document, use <Link to="/jpg-to-pdf">JPG to PDF</Link>.</li>
      </ul>
    </article>
  );
}
