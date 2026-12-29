import { describeRecord } from "./session-record.js";

const LISTED_SESSIONS = 20;
const SESSION_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
// A Claude Code that does not say which sessions are open: a record written this recently is taken as open.
const PROBABLY_OPEN_MS = 10 * 60_000;

/**
 * The sessions of a folder that can be continued, the latest first. Two processes must never write to one record, so each
 * comes with whether it is still open, here or in a terminal.
 */
export function createRecentSessions({ findRecords, readRecord, readOpenSessionIds, isSameFolder, now = Date.now }) {
  function openCheck(openHere) {
    const openElsewhere = readOpenSessionIds();
    return ({ id, lastActiveAt }) => openHere.has(id) || (openElsewhere ? openElsewhere.has(id) : now() - lastActiveAt < PROBABLY_OPEN_MS);
  }

  function* sessionsOf(folder) {
    const found = findRecords(folder).filter(({ id }) => SESSION_ID.test(id)).sort((a, b) => b.lastActiveAt - a.lastActiveAt);
    for (const record of found) {
      const pieces = readRecord(record);
      const session = pieces && describeRecord({ ...record, ...pieces });
      if (session?.title && session.folder && isSameFolder(session.folder, folder)) yield session;
    }
  }

  return {
    list(folder, openHere = new Set()) {
      const isOpen = openCheck(openHere);
      const listed = [];
      for (const { id, title, gitBranch, lastActiveAt } of sessionsOf(folder)) {
        listed.push({ id, title, gitBranch, lastActiveAt, isOpen: isOpen({ id, lastActiveAt }) });
        if (listed.length === LISTED_SESSIONS) break;
      }
      return listed;
    },
  };
}

export const NO_RECENT_SESSIONS = Object.freeze({ list: () => [] });
