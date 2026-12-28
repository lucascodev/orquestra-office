import { ORQUESTRA, STORE } from "./demo-projects.js";
import { DEMO_CONVERSATIONS } from "./text/recent-sessions.js";

const MIN = 60_000;
const HOUR = 60 * MIN;

const RECENT = {
  [ORQUESTRA]: [
    { id: "a1", ...DEMO_CONVERSATIONS.notices, ago: MIN, isOpen: true },
    { id: "5b0c1a52-0d3e-4f6b-9a71-2f1f6f0c8e11", ...DEMO_CONVERSATIONS.report, ago: 3 * HOUR, isOpen: false },
    { id: "9e4d7c30-6a25-4c1d-8b92-71d0c5a3be42", ...DEMO_CONVERSATIONS.timezone, ago: 26 * HOUR, isOpen: false },
  ],
  [STORE]: [
    { id: "2c8f6b14-93d7-4e0a-a5c6-0b7e4d19fa53", ...DEMO_CONVERSATIONS.coupon, ago: 5 * HOUR, isOpen: false },
  ],
};

export const demoRecentSessions = (folder, now) => (RECENT[folder] ?? []).map(({ ago, ...session }) => ({ ...session, lastActiveAt: now - ago }));
