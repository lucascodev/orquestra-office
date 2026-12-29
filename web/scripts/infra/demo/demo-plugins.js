import { matchesAll, wordsOf } from "../../domain/office/word-match.js";
import { DEMO_PLUGINS } from "./text/plugins.js";

const OFFICIAL = "claude-plugins-official";
const available = (name, marketplace, installCount, description, isInstalled = false) => ({ id: `${name}@${marketplace}`, name, description, marketplace, installCount, isInstalled });

const AVAILABLE = [
  available("figma", OFFICIAL, 9_120, DEMO_PLUGINS.figma, true),
  available("security-review", OFFICIAL, 4_310, DEMO_PLUGINS.security),
  available("typescript-lsp", OFFICIAL, 3_870, DEMO_PLUGINS.typescript),
  available("release-notes", DEMO_PLUGINS.marketplace, 640, DEMO_PLUGINS.releaseNotes),
  available("pixel-art", DEMO_PLUGINS.marketplace, 120, DEMO_PLUGINS.pixelArt),
];

// What the plugins screen lists in the demo; nothing is installed for real.
export const demoPlugins = (query) => ({
  office: { isInstalled: true },
  installed: [
    { id: "figma@claude-plugins-official", version: "2.1.0", scope: "user", isEnabled: true },
    { id: "orquestra-office@orquestra-office", version: "0.2.0", scope: "user", isEnabled: true },
    { id: `${DEMO_PLUGINS.translator}@${DEMO_PLUGINS.marketplace}`, version: "1.0.3", scope: "user", isEnabled: false },
  ],
  available: AVAILABLE.filter(({ name, description, marketplace }) => matchesAll(wordsOf(query), [name, description, marketplace])),
});

export const demoPluginChange = async () => ({ isDone: false, error: DEMO_PLUGINS.demoOnly });
