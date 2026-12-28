export const NOTICES_TEXT = {
  title: "Notices",
  intro: "The office calls you when this tab is hidden or out of focus. The number in the page title counts who is waiting for you.",
  kindsTitle: "Notify when",
  kinds: {
    "needs-you": { label: "an agent needs you", notice: "{name} needs you" },
    "turn-finished": { label: "a turn longer than a minute ends", notice: "{name} finished" },
    error: { label: "a session stops with an error", notice: "{name} stopped with an error" },
    "tests-failed": { label: "the tests fail", notice: "{name}'s tests failed" },
    "same-file": { label: "two sessions change the same file", notice: "{name} changed the same file" },
  },
  channelsTitle: "How to notify",
  system: "System notification",
  systemNotes: {
    default: "The browser will ask for your permission. The notification shows only the agent and the project, never the command.",
    granted: "Shows only the agent and the project, never the command. Clicking it opens the agent's sheet.",
    denied: "The browser is blocking this page's notifications. Allow them in the site permissions and reload.",
    unsupported: "This address does not allow notifications: the browser only accepts them on localhost or https. The number in the title and the sound still work.",
  },
  sound: "Short sound",
  soundNote: "Plays once, even with several notices together. The browser only plays it after the first click on the page.",
  limit: "Notices need the office open in some tab and apply only to this browser.",
  close: "Close",
};
