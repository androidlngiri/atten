import fs from "node:fs";
import path from "node:path";

// Each test file gets its own SQLite database so files can run in parallel.
const dbPath = path.join(process.cwd(), "data", `test-atten-${process.pid}.db`);

for (const suffix of ["", "-wal", "-shm"]) {
  try {
    fs.unlinkSync(dbPath + suffix);
  } catch {
    // file does not exist yet
  }
}

process.env.ATTEN_DB_PATH = dbPath;
// Tests always use the SQLite driver, even when .env points at Postgres.
process.env.ATTEN_FORCE_SQLITE = "1";
delete process.env.DATABASE_URL;

export const TEST_DB_PATH = dbPath;

export async function cleanupDb(): Promise<void> {
  // Windows keeps file handles briefly after a server exits, so retry.
  for (let attempt = 0; attempt < 5; attempt++) {
    let remaining = 0;
    for (const suffix of ["", "-wal", "-shm"]) {
      try {
        fs.unlinkSync(dbPath + suffix);
      } catch (e: any) {
        if (e?.code !== "ENOENT") remaining++;
      }
    }
    if (remaining === 0) return;
    await new Promise((r) => setTimeout(r, 200));
  }
}
