import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { env } from "../../env";
import { relations } from "./schema";

const sqlite = new Database(env.DATABASE_URL!);
export const db = drizzle({ client: sqlite, relations });
