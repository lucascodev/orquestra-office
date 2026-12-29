export const NOTICES_TEXT = {
  title: "Avisos",
  intro: "O escritório chama você quando esta aba está escondida ou sem foco. O número no título da página conta quem espera você.",
  kindsTitle: "Avisar quando",
  kinds: {
    "needs-you": { label: "um agente precisa de você", notice: "{name} precisa de você" },
    "turn-finished": { label: "um turno de mais de um minuto termina", notice: "{name} terminou" },
    error: { label: "uma sessão para com erro", notice: "{name} parou com um erro" },
    "tests-failed": { label: "os testes falham", notice: "Os testes de {name} falharam" },
    "same-file": { label: "duas sessões mudam o mesmo arquivo", notice: "{name} mudaram o mesmo arquivo" },
  },
  channelsTitle: "Como avisar",
  system: "Notificação do sistema",
  systemNotes: {
    default: "O navegador vai pedir a sua permissão. A notificação mostra só o agente e o projeto, nunca o comando.",
    granted: "Mostra só o agente e o projeto, nunca o comando. Um clique nela abre a ficha do agente.",
    denied: "O navegador está bloqueando as notificações desta página. Libere nas permissões do site e recarregue.",
    unsupported: "Este endereço não permite notificações: o navegador só aceita em localhost ou https. O número no título e o som continuam funcionando.",
  },
  sound: "Som curto",
  soundNote: "Toca uma vez, mesmo com vários avisos juntos. O navegador só toca depois do primeiro clique na página.",
  limit: "Os avisos precisam do escritório aberto em alguma aba e valem só para este navegador.",
  close: "Fechar",
};
