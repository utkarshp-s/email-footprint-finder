import { describe, expect, it } from "vitest";
import { hashEmailSHA256, isDisposableDomain, normalizeEmail } from "@/lib/services/emailService";

describe("emailService", () => {
  it("normalizes email input and computes a sha256 hash", () => {
    const result = normalizeEmail("  PERSON@OpenAI.COM  ");

    expect(result.email).toBe("person@openai.com");
    expect(result.domain).toBe("openai.com");
    expect(result.hash).toHaveLength(64);
    expect(result.hash).toBe(hashEmailSHA256("person@openai.com"));
  });

  it("detects known disposable domains", () => {
    expect(isDisposableDomain("mailinator.com")).toBe(true);
    expect(isDisposableDomain("example.com")).toBe(false);
  });

  it("rejects invalid email input", () => {
    expect(() => normalizeEmail("not an email")).toThrow();
  });
});
