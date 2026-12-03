import { Link } from 'react-router';
import { contactEmail } from './contact.ts';

declare const __FOUNDER_PHOTO__: string | undefined;

// Resolved at build time (see vite.config.ts). Empty string when no founder
// photo is present in apps/web/public/, in which case a monogram is shown.
const FOUNDER_PHOTO = typeof __FOUNDER_PHOTO__ === 'string' ? __FOUNDER_PHOTO__ : '';

export function About() {
  return (
    <div style={{ padding: '2rem 0' }}>
      <h1>About PDFSprocket</h1>
      <p>PDFSprocket is a free, privacy-focused online PDF and image tools website. Files are processed temporarily on the server and are automatically deleted two hours after processing.</p>

      <section className="founder" aria-labelledby="founder-name">
        <div className="founder__photo">
          {FOUNDER_PHOTO ? (
            <img
              src={FOUNDER_PHOTO}
              alt="Kailash Gokhe, Founder and Web Developer of PDFSprocket"
              width={120}
              height={120}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <span className="founder__initials" role="img" aria-label="Kailash Gokhe, Founder and Web Developer of PDFSprocket">KG</span>
          )}
        </div>
        <div className="founder__body">
          <h2 className="founder__name" id="founder-name">Kailash Gokhe</h2>
          <p className="founder__role">{'Founder & Web Developer, PDFSprocket'}</p>
          <p className="founder__bio">
            Kailash Gokhe created PDFSprocket with the goal of making everyday PDF and image tasks
            simpler and more accessible for users. Instead of scattered tools and complicated steps,
            the site brings common tasks such as merging, splitting, converting and compressing files
            together in one place, free and without an account.
          </p>
        </div>
      </section>

      <p><Link to="/">Back to home</Link></p>
    </div>
  );
}

export function Contact() {
  const email = contactEmail();
  return (
    <div style={{ padding: '2rem 0' }}>
      <h1>Contact Us</h1>
      <p>
        PDFSprocket is a free tool site. For help with a tool, feedback, bug reports or business
        enquiries, email us at:
      </p>
      <p><a href={`mailto:${email}`}>{email}</a></p>
      <h2>What to include</h2>
      <p>
        Mention the tool name (for example “Compress PDF”) and briefly describe what happened or
        what you need. Screenshots help, but please do not send passwords or confidential documents.
      </p>
      <h2>Response time</h2>
      <p>
        We aim to reply within a few business days. There is no account, subscription or paid
        support plan — the tools are free to use.
      </p>
      <p><Link to="/">Back to home</Link></p>
    </div>
  );
}

export function Privacy() {
  return (
    <div style={{ padding: '2rem 0' }}>
      <h1>Privacy Policy</h1>

      <h2>Files you upload</h2>
      <p>
        When you use a tool, the file(s) you choose are sent to our server and processed inside an
        isolated, per-job temporary workspace. The original upload and any result files are stored
        only for as long as they are needed and are <strong>deleted automatically two hours after
        processing</strong> by a scheduled cleanup. We do not keep permanent copies and we do not
        require an account.
      </p>
      <p>
        The contents of your documents are not logged. When an operation fails, we record only a
        short technical error code so we can diagnose problems; document text is not written to logs.
      </p>
      <p>
        Uploads are limited (for example up to 100 MB per file, up to 400 MB per job and a maximum
        number of files per tool) to keep the service stable. Please do not upload content you are
        not allowed to share.
      </p>

      <h2>AI tools</h2>
      <p>
        Some tools (such as AI PDF Summarizer and Translate PDF) send the text extracted from your
        document to a third-party AI provider so that the summary or translation can be generated.
        If these tools are enabled, that text leaves our server and is handled under the provider's
        own terms. Do not use AI tools for confidential documents.
      </p>

      <h2>Analytics and advertising</h2>
      <p>
        For basic traffic numbers this site uses a small <strong>first-party, cookieless</strong>
        analytics counter. It records the page path and the site you arrived from, and keeps an
        anonymous daily visitor hash made from your IP address, browser user agent and the date. The
        raw IP address and user agent are never written to disk, no cookies or local storage are
        used for tracking, and nothing is shared with a third party.
      </p>
      <p>
        If Google Analytics or Google AdSense are enabled (for example, in future), those scripts
        load <strong>only after you accept the cookie notice</strong>. If you decline, they are not
        loaded. Your choice is stored in your browser's local storage (key
        <code>pdfsprocket.consent</code>); it is not a cookie and it is not sent to us.
      </p>
      <p>
        Files you upload are never used for advertising and are not shared with advertisers or
        analytics providers.
      </p>

      <h2>Contact</h2>
      <p>For privacy questions, use the details on the <Link to="/contact">Contact</Link> page.</p>

      <p><Link to="/">Back to home</Link></p>
    </div>
  );
}

export function Terms() {
  return (
    <div style={{ padding: '2rem 0' }}>
      <h1>Terms of Service</h1>

      <h2>Use of the service</h2>
      <p>
        PDFSprocket provides free online tools for working with PDF and image files. You may use the
        service for personal or commercial purposes. You are responsible for the files you upload and
        for having the right to process them.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Do not upload illegal, harmful or infringing content, and do not attempt to disrupt, overload
        or abuse the service. We may limit or block usage (for example through rate limits) to protect
        the service and other users.
      </p>

      <h2>No account, no guarantees</h2>
      <p>
        The tools are provided free of charge and without any warranty. We do not guarantee that a
        tool will be available at all times or that output will be free of errors. Keep your own copy
        of any important document, because uploaded files and results are deleted automatically after
        two hours.
      </p>

      <h2>Changes</h2>
      <p>These terms may be updated from time to time. Continued use of the site means you accept the current terms.</p>

      <p><Link to="/">Back to home</Link></p>
    </div>
  );
}

export function Disclaimer() {
  return (
    <div style={{ padding: '2rem 0' }}>
      <h1>Disclaimer</h1>

      <h2>Tools are provided "as is"</h2>
      <p>
        The tools on PDFSprocket are provided as-is and may produce results that differ from your
        expectations. You are responsible for checking any output before relying on it.
      </p>

      <h2>Not professional advice</h2>
      <p>
        Nothing on this site is legal, financial or other professional advice. Tools such as Redact
        PDF and Sign PDF are technical utilities only and do not create a legally binding signature or
        guarantee that content is unrecoverable in every viewer.
      </p>

      <h2>Third-party components</h2>
      <p>
        Some tools depend on software running on our servers and may be unavailable from time to time;
        when that happens the tool reports that it is temporarily unavailable rather than failing
        silently.
      </p>

      <h2>Availability</h2>
      <p>We do not guarantee that the service will be available, uninterrupted or error-free.</p>

      <p><Link to="/">Back to home</Link></p>
    </div>
  );
}
