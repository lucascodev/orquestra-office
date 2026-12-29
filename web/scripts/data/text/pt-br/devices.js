// The phrases with {command} are drawn as HTML, with the command in a code element.
export const DEVICES_TEXT = {
  unknownBrowser: "Navegador",
  deviceLabel: "{browser} no {system}",
  leave: "Sair deste",
  revoke: "Revogar",
  current: "este aparelho",
  used: "usado {when}",
  loadFailed: "Não deu para carregar os aparelhos.",
  unpaired: {
    title: "Este navegador não está pareado",
    secretMissing: "O coletor não achou o segredo do escritório. Rode {command} nesta máquina e reinicie o coletor (no Docker, {restart}).",
    runHere: "Para abrir o escritório já pareado, rode no terminal desta máquina, na pasta do escritório:",
    otherBrowser: "Ele abre o navegador padrão. Se você usa outro navegador, copie o endereço que o comando mostra.",
    otherDevice: "Abra o escritório no computador, clique em {devices} e depois em {pair}. Leia o QR com este aparelho ou abra o link que aparece lá.",
    devices: "Aparelhos",
    pair: "Parear aparelho",
  },
  code: {
    failed: "Não deu para gerar um código agora. Espere os códigos abertos vencerem (2 minutos) e tente de novo.",
    qr: "QR para parear outro aparelho",
    instructions: "Leia o QR com o outro aparelho ou abra este link nele:",
    validity: "Vale até {time} e uma vez só. O aparelho precisa estar na mesma rede.",
  },
};

export const SECURITY_TEXT = {
  secretMissing: "O coletor não achou o segredo do escritório: as decisões voltam para o terminal. Rode {command} e reinicie o coletor.",
  legacyHooks: "Há hooks de uma versão antiga neste computador, e o escritório ignora o que eles mandam. Rode {command} (e {codexCommand}, se usa o Codex).",
};
