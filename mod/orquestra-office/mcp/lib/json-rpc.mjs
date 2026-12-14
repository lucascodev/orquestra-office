// The few JSON-RPC answers an MCP server gives over stdio, one JSON object per line.
export const JSON_RPC_ERROR = Object.freeze({ PARSE: -32700, INVALID_REQUEST: -32600, METHOD_NOT_FOUND: -32601, INVALID_PARAMS: -32602 });

export const resultOf = (id, result) => ({ jsonrpc: "2.0", id, result });
export const errorOf = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
