import { z } from "zod";

const controlCharacters = /[\u0000-\u001f\u007f]/g;

export const lookupRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Email address is too long.")
    .email("Enter a valid email address.")
});

export type LookupRequestInput = z.infer<typeof lookupRequestSchema>;

export function sanitizeEmailInput(value: string): string {
  return value.replace(controlCharacters, "").trim().toLowerCase();
}

export function getEmailDomain(email: string): string {
  const [, domain = ""] = email.split("@");
  return domain.toLowerCase();
}

export function getEmailLocalPart(email: string): string {
  const [local = ""] = email.split("@");
  return local.toLowerCase();
}
