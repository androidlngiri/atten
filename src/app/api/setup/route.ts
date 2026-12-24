import { json } from "@/lib/api";
import { needsOwner } from "@/lib/owner";

/** The sign-in page asks this to show the first-run setup link. */
export async function GET() {
  return json({ needsOwner: await needsOwner() });
}
