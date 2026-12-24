/**
 * Nepali mobile numbers only.
 * People type "9812345678"; the database keeps "+9779812345678".
 */
export const COUNTRY_CODE = "+977";

/** Strips spaces, dashes and brackets so "98-1234-5678" still works. */
export function digitsOnly(input: string): string {
  return String(input ?? "").replace(/\D/g, "");
}

/** True for a 10 digit Nepali mobile number that starts with 9. */
export function isNepaliMobile(national: string): boolean {
  return /^9\d{9}$/.test(national);
}

/**
 * Accepts "9812345678", "+9779812345678", "00977 9812345678" or "9779812345678"
 * and returns "+9779812345678". Returns null when the number is not Nepali mobile.
 */
export function normalizePhone(input: string): string | null {
  const digits = digitsOnly(input);
  if (/^9\d{9}$/.test(digits)) return COUNTRY_CODE + digits;
  if (/^9779\d{9}$/.test(digits)) return COUNTRY_CODE + digits.slice(3);
  if (/^009779\d{9}$/.test(digits)) return COUNTRY_CODE + digits.slice(5);
  return null;
}

/** "+9779812345678" becomes "9812345678". */
export function nationalPhone(e164: string): string {
  const digits = digitsOnly(e164);
  return digits.startsWith("977") ? digits.slice(3) : digits;
}

/** "9812345678" becomes "981 234 5678" for display. */
export function prettyPhone(e164: string): string {
  const n = nationalPhone(e164);
  if (!isNepaliMobile(n)) return e164;
  return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
}
