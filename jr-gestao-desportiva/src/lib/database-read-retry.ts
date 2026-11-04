const readOperations = new Set([
  "findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate", "groupBy",
]);
const connectionCodes = new Set(["P1001", "P1002", "P1017", "EHOSTUNREACH", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "EPIPE"]);

function isConnectionError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if ("code" in error && typeof error.code === "string" && connectionCodes.has(error.code)) return true;
  if ("message" in error && error.message === "Connection terminated unexpectedly") return true;
  return "cause" in error && error.cause !== error && isConnectionError(error.cause);
}

export async function retryDatabaseRead<T>(operation: string, query: () => Promise<T>, wait = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds))): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await query();
    } catch (error) {
      if (!readOperations.has(operation) || !isConnectionError(error) || attempt >= 2) throw error;
      await wait(attempt === 0 ? 250 : 750);
    }
  }
}
