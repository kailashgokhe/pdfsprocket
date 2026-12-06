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
