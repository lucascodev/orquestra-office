import { JSON_RPC_ERROR, errorOf, resultOf } from "./json-rpc.mjs";

const SERVER_INFO = Object.freeze({ name: "orquestra-office-memoria", version: "0.2.0" });
// Echoed back when the client asks for it; the tools this server offers read the same in every version so far.
const FALLBACK_PROTOCOL = "2025-06-18";
const isNotification = (message) => message.id === undefined;

/**
 * Answers one MCP message: the handshake, the list of tools and a call to one of them. Notifications get no answer. The
 * tools are given, so this knows nothing about the office.
 */
export function createMcpServer({ tools, instructions = "" }) {
  const byName = new Map(tools.map((tool) => [tool.definition.name, tool]));

  async function callTool(id, params) {
    const tool = byName.get(params?.name);
    if (!tool) return errorOf(id, JSON_RPC_ERROR.INVALID_PARAMS, `Ferramenta desconhecida: ${String(params?.name)}`);
    const { text, isError = false } = await tool.call(params?.arguments ?? {});
    return resultOf(id, { content: [{ type: "text", text }], isError });
  }

  return async function answer(message) {
    if (!message || typeof message !== "object" || message.jsonrpc !== "2.0") return errorOf(message?.id ?? null, JSON_RPC_ERROR.INVALID_REQUEST, "Pedido inválido");
    if (isNotification(message)) return null;
    switch (message.method) {
      case "initialize":
        return resultOf(message.id, {
          protocolVersion: typeof message.params?.protocolVersion === "string" ? message.params.protocolVersion : FALLBACK_PROTOCOL,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
          instructions,
        });
      case "ping":
        return resultOf(message.id, {});
      case "tools/list":
        return resultOf(message.id, { tools: tools.map((tool) => tool.definition) });
      case "tools/call":
        return callTool(message.id, message.params);
      default:
        return errorOf(message.id, JSON_RPC_ERROR.METHOD_NOT_FOUND, `Método desconhecido: ${String(message.method)}`);
    }
  };
}
