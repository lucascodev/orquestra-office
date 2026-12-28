import { shortcutTarget } from "../domain/office/page-shortcuts.js";
import { listenForPageShortcuts } from "./keyboard-shortcuts.js";

/** The page's keys: P and ? act on the page, F and T on the agent pointed at, opened or followed. */
export function listenForAgentShortcuts({ headquarters, peek, drawer, onRequest, onSearch, onWrite, shortcutsDialog }) {
  // With nobody pointed at, opened or followed, the search is where an agent is chosen.
  const withTargetAgent = (act) => () => {
    const agentKey = shortcutTarget({ peekedKey: peek.pointedKey(), openKey: drawer.openAgentKey(), followedKey: headquarters?.followedKey() });
    if (agentKey) act(agentKey);
    else onSearch();
  };

  function toggleFollowing(agentKey) {
    if (headquarters?.followedKey() === agentKey) headquarters.stopFollowing();
    else headquarters?.follow(agentKey);
  }

  // Opening again the sheet that is already open would throw away what was being written in it.
  function writeTo(agentKey) {
    peek.hide();
    if (drawer.openAgentKey() === agentKey) drawer.focusOn("message");
    else onWrite(agentKey);
  }

  const actions = {
    request: onRequest,
    follow: withTargetAgent(toggleFollowing),
    write: withTargetAgent(writeTo),
    help: () => shortcutsDialog.show(),
  };
  listenForPageShortcuts((shortcut) => actions[shortcut](), { areOn: shortcutsDialog.areOn });
}
