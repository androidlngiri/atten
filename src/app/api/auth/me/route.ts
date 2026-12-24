import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, json } from "@/lib/api";

export async function GET() {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u) return json({ user: null }, 401);
  return json({ user: u });
}