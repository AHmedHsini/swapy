import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import pg from "pg";

// Uses the Node.js pg driver — bypasses Prisma's native Rust engine binary
// which cannot connect to Docker Desktop on Windows via localhost.
const pool = new pg.Pool({
  connectionString: process.env["DATABASE_URL"] ?? "",
  ssl: false,
});

const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({
  adapter,
  log: process.env["NODE_ENV"] === "development" ? ["error", "warn"] : ["error"],
} as ConstructorParameters<typeof PrismaClient>[0]);
