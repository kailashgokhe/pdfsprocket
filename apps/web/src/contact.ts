// Public contact address for the Contact page (build-time VITE variable).
// Returns null when unset or malformed, so the page never shows an invented
// address. When null, the page says contact details are not configured yet.
export function contactEmail(): string | null {
  const value = import.meta.env.VITE_CONTACT_EMAIL?.trim();
  if (!value) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}
