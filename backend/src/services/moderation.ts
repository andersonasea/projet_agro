/**
 * Detect contact-sharing attempts to reduce off-platform bypass.
 * Kept conservative to avoid blocking normal product talk (quantities, prices).
 */
const CONTACT_PATTERNS = [
  /\+243[\s\-.]?\d{9}/i,
  /\b243[\s\-.]?\d{9}\b/,
  /\b0[89]\d{8}\b/,
  /whats\s*app/i,
  /\bwa\.me\b/i,
  /\bt\.me\b/i,
  /\btelegram\b/i,
  /\bappel(?:le|ez)?[- ]?moi\b/i,
  /\bmon\s+num(?:[eé]ro)?\b/i,
];

export function containsContactShare(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) return false;
  return CONTACT_PATTERNS.some((pattern) => pattern.test(normalized));
}
