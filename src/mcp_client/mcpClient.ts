// src/mcp_client/mcpClient.ts
import axios from 'axios';

export interface MCPToolCall {
  name: string;
  arguments?: Record<string, any>;
}

export interface MCPRequest {
  method: string;
  params?: any;
  id?: string | number;
}

export interface MCPResponse {
  jsonrpc: '2.0';
  id?: string | number;
  result?: any;
  error?: { code: number; message: string };
}

export class MCPClient {
  private url: string;

  constructor(serverUrl: string) {
    this.url = serverUrl;
  }

  /** Call a generic MCP method */
  private async callMethod(method: string, params?: any): Promise<MCPResponse> {
    const body: MCPRequest = { method, params, id: Date.now() };
    try {
      const response = await axios.post<MCPResponse>(this.url, body);
      return response.data;
    } catch (err: any) {
      console.error(`Error calling MCP method "${method}":`, err.message || err);
      throw err;
    }
  }

  /** Initialize the session and get server info */
  async initialize() {
    const res = await this.callMethod('initialize');
    return res.result;
  }

  /** List tools from the MCP server */
  async listTools() {
    const res = await this.callMethod('tools/list');
    return res.result?.tools || [];
  }

  /** Call a specific tool */
  async callTool(toolCall: MCPToolCall) {
    const res = await this.callMethod('tools/call', {
      name: toolCall.name,
      arguments: toolCall.arguments,
    });

    if (res.error) throw new Error(res.error.message);

    return res.result?.content?.[0]?.text ?? null;
  }
}
