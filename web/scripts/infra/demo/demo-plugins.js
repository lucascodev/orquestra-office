import { matchesAll, wordsOf } from "../../domain/office/word-match.js";

const DEMO_ONLY = "Na prévia com dados de exemplo não dá para instalar nem mudar plugins.";
const OFFICIAL = "claude-plugins-official";
const available = (name, marketplace, installCount, description, isInstalled = false) => ({ id: `${name}@${marketplace}`, name, description, marketplace, installCount, isInstalled });

const AVAILABLE = [
  available("figma", OFFICIAL, 9_120, "Do design ao código e de volta.", true),
  available("security-review", OFFICIAL, 4_310, "Revisão de segurança do código da branch."),
  available("typescript-lsp", OFFICIAL, 3_870, "Dá ao agente os erros de tipo e as definições do editor."),
  available("release-notes", "exemplo", 640, "Escreve as notas da versão a partir das pull requests."),
  available("pixel-art", "exemplo", 120, "Desenha sprites em pixel art."),
];

// What the plugins screen lists in the demo; nothing is installed for real.
export const demoPlugins = (query) => ({
  office: { isInstalled: true },
  installed: [
    { id: "figma@claude-plugins-official", version: "2.1.0", scope: "user", isEnabled: true },
    { id: "orquestra-office@orquestra-office", version: "0.2.0", scope: "user", isEnabled: true },
    { id: "tradutor@exemplo", version: "1.0.3", scope: "user", isEnabled: false },
  ],
  available: AVAILABLE.filter(({ name, description, marketplace }) => matchesAll(wordsOf(query), [name, description, marketplace])),
});

export const demoPluginChange = async () => ({ isDone: false, error: DEMO_ONLY });
