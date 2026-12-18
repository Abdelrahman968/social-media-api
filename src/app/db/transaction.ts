import mongoose, { type ClientSession } from "mongoose";

let transactionsSupported: boolean | null = null;

const detectTransactionSupport = async (): Promise<boolean> => {
  if (transactionsSupported !== null) {
    return transactionsSupported;
  }

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false;
  }

  try {
    const hello = (await mongoose.connection.db.admin().command({
      hello: 1,
    })) as { setName?: string; msg?: string };

    transactionsSupported = Boolean(hello.setName) || hello.msg === "isdbgrid";
  } catch {
    transactionsSupported = false;
  }

  return transactionsSupported;
};

export const withTransaction = async <T>(
  operation: (session: ClientSession | null) => Promise<T>,
): Promise<T> => {
  if (!(await detectTransactionSupport())) {
    return operation(null);
  }

  const session = await mongoose.startSession();

  try {
    let result!: T;

    await session.withTransaction(async () => {
      result = await operation(session);
    });

    return result;
  } finally {
    await session.endSession();
  }
};
