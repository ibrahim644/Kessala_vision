import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaKeepAlive: NodeJS.Timeout | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

if (!globalForPrisma.prismaKeepAlive) {
  globalForPrisma.prismaKeepAlive = setInterval(() => {
    void prisma.$queryRaw`SELECT 1`.catch((error) => {
      console.warn("Database keepalive failed", error);
    });
  }, 4 * 60 * 1000);
  globalForPrisma.prismaKeepAlive.unref();
}
