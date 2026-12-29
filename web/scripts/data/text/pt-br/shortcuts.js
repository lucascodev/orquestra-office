export const SHORTCUT_TEXT = {
  groups: [
    {
      title: "Em qualquer lugar da página",
      keys: [
        [["P"], "ir para o pedido que espera você, sem decidir nada"],
        [["F"], "seguir com a câmera o agente sob o mouse ou o da ficha aberta; de novo, parar de seguir"],
        [["T"], "abrir a ficha do agente e escrever para ele"],
        [["?"], "abrir esta lista"],
        [["Ctrl", "K"], "buscar agente, sala ou ação"],
        [["Esc"], "fechar o que estiver aberto"],
      ],
    },
    {
      title: "Com o foco no mapa",
      keys: [
        [["←", "↑", "→", "↓"], "mover"],
        [["+", "−"], "aproximar e afastar"],
        [["0"], "enquadrar a Sede inteira"],
        [["Esc"], "parar de seguir"],
      ],
    },
    {
      title: "Com o foco no pedido",
      keys: [
        [["A"], "permitir (um plano só se aprova pelo botão)"],
        [["N"], "negar"],
      ],
    },
    {
      title: "Com o mouse no mapa",
      keys: [
        [["Parar sobre um agente"], "ver o que ele faz agora"],
        [["Clique"], "abrir a ficha do agente ou da sala"],
        [["Duplo clique"], "seguir o agente ou enquadrar a sala"],
      ],
    },
  ],
  noRequest: "Nenhum pedido esperando você.",
};
