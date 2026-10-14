export type EmailResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

// Intentionally simple + linear (no catastrophic backtracking): one @, a dot
// in the domain, no whitespace. We validate shape, not deliverability.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * A tiny starter list of throwaway-email domains. This is deliberately short:
 * blocking disposable signups trades a cleaner list against the risk of
 * rejecting real users on niche providers — so it should grow carefully.
 */
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "trashmail.com",
  "yopmail.com",
]);

function isDisposableDomain(domain: string): boolean {
  return DISPOSABLE_DOMAINS.has(domain);
}

/**
 * Validate + normalize a waitlist email.
 * Normalization = trim + lowercase, so "  Me@Company.Dev " and
 * "me@company.dev" are treated as the same signup (dedupe-friendly).
 */
export function validateAndNormalizeEmail(raw: unknown): EmailResult {
  if (typeof raw !== "string") {
    return { ok: false, error: "Please enter an email address." };
  }

  const email = raw.trim().toLowerCase();

  if (email.length < 5 || email.length > 254) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "That doesn't look like a valid email." };
  }

  const domain = email.slice(email.indexOf("@") + 1);
  if (isDisposableDomain(domain)) {
    return { ok: false, error: "Please use a permanent email address." };
  }

  return { ok: true, email };
}
