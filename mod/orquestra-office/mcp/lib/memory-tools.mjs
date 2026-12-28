import { OfficeUnavailableError } from "./office-client.mjs";

const OFFICE_CLOSED = "O Orquestra Office não respondeu. Ele precisa estar rodando nesta máquina, com o instalador já executado, para guardar a memória do projeto.";
const NOTHING_FOUND = "Nenhuma nota encontrada na memória deste projeto.";
const MEMORY_FULL = "A memória deste projeto está cheia. Esqueça notas antigas com memoria_esquecer antes de salvar outra.";
const NOT_FOUND = "Essa nota não existe na memória deste projeto.";
const INVALID = "A nota precisa de um título e de um texto.";
const ERROR_OF_STATUS = { 400: INVALID, 404: NOT_FOUND, 409: MEMORY_FULL };

const CLAUDE_SOURCE = "claude";
const CLAUDE_MARK = "[memória do Claude Code]";
// Claude Code's own notes are files, some of many pages; the start says whether one is worth opening.
const TEXT_LIMIT = 4_000;
const CUT_MARK = "\n… (continua no arquivo da nota)";

const cut = (text) => (text.length > TEXT_LIMIT ? `${text.slice(0, TEXT_LIMIT)}${CUT_MARK}` : text);
const markOf = (note) => (note.source === CLAUDE_SOURCE ? CLAUDE_MARK : `[${note.id}]`);
const noteLine = (note) => `- ${markOf(note)} ${note.title}${note.isPinned ? " (fixada)" : ""}${note.tags.length ? ` #${note.tags.join(" #")}` : ""}\n  ${cut(note.text).replace(/\n/g, "\n  ")}`;

export const MEMORY_TOOL_DEFINITIONS = Object.freeze({
  search: {
    name: "memoria_buscar",
    title: "Buscar na memória do projeto",
    description: "Busca nas notas que você, outros agentes e as pessoas do time guardaram sobre este projeto no Orquestra Office, e nas que o próprio Claude Code guarda dele. Sem consulta, lista as notas fixadas e as mais recentes.",
    inputSchema: { type: "object", properties: { consulta: { type: "string", description: "Palavras a procurar no título, nas tags e no texto das notas." } } },
    annotations: { readOnlyHint: true },
  },
  save: {
    name: "memoria_salvar",
    title: "Salvar na memória do projeto",
    description: "Guarda um fato durável sobre este projeto, para as próximas sessões: decisões, convenções, comandos, armadilhas. Uma nota com o título de outra a substitui. Nunca guarde segredos, tokens ou senhas.",
    inputSchema: {
      type: "object",
      properties: {
        titulo: { type: "string", description: "Título curto e único, até 120 caracteres." },
        texto: { type: "string", description: "O fato em poucas linhas, até 4 000 caracteres. Use [[Título]] para ligar a outra nota." },
        tags: { type: "array", items: { type: "string" }, description: "Até 8 tags, como deploy ou banco." },
        fixar: { type: "boolean", description: "Fixa a nota, para ela vir sempre no começo das sessões; false desafixa. Sem este campo, uma nota atualizada continua como estava." },
      },
      required: ["titulo", "texto"],
    },
  },
  forget: {
    name: "memoria_esquecer",
    title: "Esquecer uma nota",
    description: "Apaga da memória deste projeto uma nota que ficou errada ou velha, pelo id que memoria_buscar mostra.",
    inputSchema: { type: "object", properties: { id: { type: "string", description: "O id da nota, entre colchetes na busca." } }, required: ["id"] },
    annotations: { destructiveHint: true },
  },
});

/** The three memory tools, each asking the office about the project of this session's folder. */
export function createMemoryTools({ post, projectRoot }) {
  async function ask(path, payload, describe) {
    try {
      const { status, body } = await post(path, { project_root: projectRoot(), ...payload });
      if (status === 200) return { text: describe(body) };
      return { text: ERROR_OF_STATUS[status] ?? `O Orquestra Office recusou o pedido (${status}).`, isError: true };
    } catch (error) {
      if (error instanceof OfficeUnavailableError) return { text: OFFICE_CLOSED, isError: true };
      throw error;
    }
  }

  return [
    {
      definition: MEMORY_TOOL_DEFINITIONS.search,
      call: ({ consulta }) => ask("/mod/memory/search", { query: typeof consulta === "string" ? consulta : "" }, ({ notes = [] }) => (notes.length ? notes.map(noteLine).join("\n") : NOTHING_FOUND)),
    },
    {
      definition: MEMORY_TOOL_DEFINITIONS.save,
      call: ({ titulo, texto, tags, fixar }) => ask("/mod/memory/save", { title: titulo, text: texto, tags, pinned: typeof fixar === "boolean" ? fixar : undefined }, ({ note }) => `Nota salva: [${note.id}] ${note.title}`),
    },
    {
      definition: MEMORY_TOOL_DEFINITIONS.forget,
      call: ({ id }) => ask("/mod/memory/forget", { id }, () => "Nota esquecida."),
    },
  ];
}
