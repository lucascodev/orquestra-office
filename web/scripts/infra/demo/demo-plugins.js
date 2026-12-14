const DEMO_ONLY = "Na prévia com dados de exemplo não dá para instalar plugins.";

// What the plugins screen lists in the demo; nothing is installed for real.
export const demoPlugins = () => ({
  office: { isInstalled: true },
  installed: [
    { id: "orquestra-office@orquestra-office", version: "0.2.0", scope: "user", isEnabled: true },
    { id: "figma@claude-plugins-official", version: "2.1.0", scope: "user", isEnabled: true },
  ],
  available: [
    { id: "figma@claude-plugins-official", name: "figma", description: "Do design ao código e de volta.", marketplace: "claude-plugins-official", installCount: 9_120, isInstalled: true },
    { id: "security-review@claude-plugins-official", name: "security-review", description: "Revisão de segurança do código da branch.", marketplace: "claude-plugins-official", installCount: 4_310, isInstalled: false },
    { id: "pixel-art@exemplo", name: "pixel-art", description: "Desenha sprites em pixel art.", marketplace: "exemplo", installCount: 120, isInstalled: false },
  ],
  skills: [{ name: "revisar-pr", description: "Revisa uma pull request e monta os comentários." }],
});

export const demoPluginChange = async () => ({ isDone: false, error: DEMO_ONLY });
