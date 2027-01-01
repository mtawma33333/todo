import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

// Runs before any test file (and therefore before src/app is imported), so the
// database module picks up the test database instead of the dev one.
const testDbPath = join(import.meta.dir, "test.db");

// Within one `bun test` run all test files share a process; reset only once so
// we never delete the file out from under an open connection.
const resetKey = "__todoApiTestDbReset";
const globalWithReset = globalThis as typeof globalThis & { [resetKey]?: boolean };

if (!globalWithReset[resetKey]) {
  globalWithReset[resetKey] = true;

  if (existsSync(testDbPath)) rmSync(testDbPath);
  process.env.DATABASE_URL = testDbPath;

  const result = Bun.spawnSync(["bun", "x", "drizzle-kit", "push", "--force"], {
    cwd: join(import.meta.dir, ".."),
    env: { ...process.env, DATABASE_URL: testDbPath },
    stdout: "inherit",
    stderr: "inherit",
  });
  if (result.exitCode !== 0) {
    throw new Error(`drizzle-kit push failed with exit code ${result.exitCode}`);
  }
}
