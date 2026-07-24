import { readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const sql = await readFile(new URL("../db/migrations/001_initial.sql", import.meta.url), "utf8");
const client = new pg.Client({
  connectionString: url,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined
});
await client.connect();
try {
  await client.query(sql);
  console.log("ProofOS database migration completed.");
} finally {
  await client.end();
}
