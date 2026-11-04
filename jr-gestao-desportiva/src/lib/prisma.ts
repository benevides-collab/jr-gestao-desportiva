import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { retryDatabaseRead } from "@/lib/database-read-retry";

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrisma>;
};

function createPrisma(connectionString: string) {
  const adapter = new PrismaPg({ connectionString, keepAlive: true, connectionTimeoutMillis: 10000 });
  return new PrismaClient({ adapter }).$extends({
    name: "retry-transient-reads",
    query: {
      $allModels: {
        $allOperations({ operation, args, query }) {
          return retryDatabaseRead(operation, () => query(args));
        },
      },
    },
  });
}

export type DatabaseTransaction = Parameters<Parameters<ReturnType<typeof createPrisma>["$transaction"]>[0]>[0];

export function getPrisma() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL nao configurada.");
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrisma(connectionString);
  }

  return globalForPrisma.prisma;
}
