import mongoose from 'mongoose';

let replicaSetSupportCache = null;

/**
 * Detects whether the connected MongoDB server supports multi-document transactions.
 * Standalone MongoDB instances do not support transactions; replica sets and Atlas do.
 */
export const supportsTransactions = async () => {
  if (replicaSetSupportCache !== null) {
    return replicaSetSupportCache;
  }

  try {
    const admin = mongoose.connection.db.admin();
    const info = await admin.command({ hello: 1 });
    replicaSetSupportCache = Boolean(info.setName || info.msg === 'isdbgrid');
  } catch {
    replicaSetSupportCache = false;
  }

  return replicaSetSupportCache;
};

/**
 * Executes a callback inside a MongoDB transaction when supported.
 * On standalone MongoDB (common in local dev), runs without a session so
 * callers rely on atomic conditional updates (`$gte` / `$inc`) for safety.
 */
export const runWithTransaction = async (work) => {
  const useTxn = await supportsTransactions();

  if (!useTxn) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};
