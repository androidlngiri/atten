export const TZ = "Asia/Kathmandu";

export function nowUtc(): Date {
  return new Date();
}

export function toKathmandu(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleString("en-GB", { timeZone: TZ });
}

export function kathmanduDate(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
}

export function kathmanduTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleTimeString("en-GB", { timeZone: TZ, hour12: false });
}