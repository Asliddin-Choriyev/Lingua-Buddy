/**
 * In-memory matchmaking queue.
 *
 * MVP note: this is a single-process, in-memory queue. It resets whenever
 * the server restarts and does not work across multiple server instances.
 * For production scale, replace with a shared store (e.g. Redis) and the
 * Socket.IO Redis adapter so multiple server processes can share state.
 */

/** @type {{ socketId: string, profile: { name: string, nativeLang: string, targetLang: string }, joinedAt: number }[]} */
let queue = [];

/**
 * Try to find a compatible partner already waiting in the queue.
 *
 * Preference order:
 *   1. Mutual exchange match - the other person's native language is what
 *      I want to practice, AND my native language is what they want to
 *      practice. This is the ideal "true exchange" pairing.
 *   2. Partial match - either side can help the other, even if it's not
 *      a perfect two-way fit (e.g. both people want to practice English,
 *      one of them natively).
 *
 * Returns the matched queue entry (already removed from the queue), or
 * null if nobody suitable is currently waiting.
 */
function findMatch(user) {
  const { nativeLang, targetLang } = user.profile;

  let idx = queue.findIndex(
    (u) =>
      u.socketId !== user.socketId &&
      u.profile.nativeLang === targetLang &&
      u.profile.targetLang === nativeLang
  );

  if (idx === -1) {
    idx = queue.findIndex(
      (u) =>
        u.socketId !== user.socketId &&
        (u.profile.nativeLang === targetLang || u.profile.targetLang === nativeLang)
    );
  }

  if (idx === -1) return null;

  const [match] = queue.splice(idx, 1);
  return match;
}

function addToQueue(user) {
  // Avoid duplicate entries if a client re-emits join-queue.
  queue = queue.filter((u) => u.socketId !== user.socketId);
  queue.push({ ...user, joinedAt: Date.now() });
}

function removeFromQueue(socketId) {
  queue = queue.filter((u) => u.socketId !== socketId);
}

function queueSize() {
  return queue.length;
}

module.exports = { findMatch, addToQueue, removeFromQueue, queueSize };
