/**
 * UserLockManager
 * ===============
 * Per-user async mutex using a Map of Promises.
 * Prevents race conditions when two requests for the same userId
 * arrive simultaneously — they queue behind each other.
 *
 * MongoDB's atomic findOneAndUpdate + unique index on idempotencyKey
 * is a second line of defense (DB-level), but this in-process lock
 * avoids unnecessary DB round-trips for obvious duplicates.
 */

class UserLockManager {
  constructor() {
    this._locks = new Map(); // userId → Promise chain
  }

  /**
   * Acquire lock for a userId, run fn(), then release.
   * If another request holds the lock, this will queue.
   */
  async run(userId, fn) {
    // If no lock exists, create one with a resolved promise
    const current = this._locks.get(userId) ?? Promise.resolve();

    let releaseLock;
    // Chain onto existing lock, creating a new tail
    const next = current.then(() => new Promise((resolve) => (releaseLock = resolve)));
    this._locks.set(userId, next);

    await current; // Wait for previous task to finish
    try {
      return await fn();
    } finally {
      releaseLock(); // Release our slot so the next waiter can proceed
      // Cleanup if no one else is waiting
      if (this._locks.get(userId) === next) {
        this._locks.delete(userId);
      }
    }
  }
}

export const userLockManager = new UserLockManager();
