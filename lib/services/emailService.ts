import { createHash } from "node:crypto";
import { getEmailDomain, lookupRequestSchema, sanitizeEmailInput } from "@/utils/validators";

const disposableDomains = new Set([
  "10minutemail.com",
  "guerrillamail.com",
  "mailinator.com",
  "temp-mail.org",
  "throwawaymail.com",
  "yopmail.com"
]);

export interface NormalizedEmail {
  email: string;
  domain: string;
  hash: string;
  isDisposable: boolean;
}

export function hashEmailSHA256(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export function isDisposableDomain(domain: string): boolean {
  return disposableDomains.has(domain.toLowerCase());
}

export function normalizeEmail(rawEmail: string): NormalizedEmail {
  const sanitized = sanitizeEmailInput(rawEmail);
  const parsed = lookupRequestSchema.parse({ email: sanitized });
  const domain = getEmailDomain(parsed.email);

  return {
    email: parsed.email,
    domain,
    hash: hashEmailSHA256(parsed.email),
    isDisposable: isDisposableDomain(domain)
  };
}
