import { PrismaClient } from "@prisma/client";

// Next.js hot-reloads modules in dev, which would otherwise spawn a new
// PrismaClient (and a new SQLite connection) on every file save. We cache
// the instance on the global object to prevent that.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
