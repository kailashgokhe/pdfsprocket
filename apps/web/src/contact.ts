// Public contact address shown on the Contact page. This is baked into the
// browser bundle (not a secret). A real default is included so local, CI and
// Docker builds all show a working address without extra configuration;
// VITE_CONTACT_EMAIL can override it at build time.
const DEFAULT_CONTACT_EMAIL = 'gokhekailash@gmail.com';

export function contactEmail(): string {
  const value = import.meta.env.VITE_CONTACT_EMAIL?.trim();
  if (!value) return DEFAULT_CONTACT_EMAIL;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : DEFAULT_CONTACT_EMAIL;
}
