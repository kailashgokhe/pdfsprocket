// Public contact details shown on the Contact page. These are baked into the
// browser bundle (not secrets). A real default email is included so local, CI
// and Docker builds all show a working address without extra configuration;
// VITE_CONTACT_EMAIL / VITE_CONTACT_ADDRESS can override them at build time.
const DEFAULT_CONTACT_EMAIL = 'gokhekailash@gmail.com';

export function contactEmail(): string {
  const value = import.meta.env.VITE_CONTACT_EMAIL?.trim();
  if (!value) return DEFAULT_CONTACT_EMAIL;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : DEFAULT_CONTACT_EMAIL;
}

export function contactAddress(): string | null {
  const value = import.meta.env.VITE_CONTACT_ADDRESS?.trim();
  return value ? value : null;
}
