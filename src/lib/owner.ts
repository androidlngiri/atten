import { dbGet } from "./db";
import { nowIso } from "./db";

/**
 * The platform has exactly one owner account. Until one exists, the setup
 * screens are the only way in. Nobody's number is written into the code.
 */
export async function needsOwner(): Promise<boolean> {
  const row = await dbGet<{ c: number }>(`SELECT COUNT(*) c FROM users WHERE is_super_admin = 1`);
  return (row?.c ?? 0) === 0;
}

/**
 * Makes this phone the platform owner. Returns null when another request won
 * the race or an owner already exists, so two people can never both become owner.
 */
export async function claimOwner(phone: string, fullName: string): Promise<{ id: string } | null> {
  const existing = await dbGet<{ id: string }>(`SELECT id FROM users WHERE phone_e164 = ?`, [phone]);
  if (existing) {
    const promoted = await dbGet<{ id: string }>(
      `UPDATE users SET is_super_admin = 1
        WHERE id = ?
          AND NOT EXISTS (SELECT 1 FROM users WHERE is_super_admin = 1)
        RETURNING id`,
      [existing.id]
    );
    return promoted ?? null;
  }
  const created = await dbGet<{ id: string }>(
    `INSERT INTO users (id, phone_e164, full_name, status, created_at, is_super_admin)
     SELECT ?, ?, ?, 'active', ?, 1
      WHERE NOT EXISTS (SELECT 1 FROM users WHERE is_super_admin = 1)
     RETURNING id`,
    [crypto.randomUUID(), phone, fullName || "Platform owner", nowIso()]
  );
  return created ?? null;
}
