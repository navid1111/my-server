import axios from 'axios';
import { EventSource } from 'eventsource';

export interface MCPToolCall { name: string; arguments?: Record<string, any>; }
export interface MCPRequest { method: string; params?: any; id?: string | number; }
export interface MCPResponse { jsonrpc: '2.0'; id?: string | number; result?: any; error?: { code: number; message: string }; }

export class MCPClient {
  private url: string;
  private sseUrl: string;

  constructor(serverUrl: string) {
    this.url = serverUrl;
    this.sseUrl = serverUrl.replace(/\/$/, '') + '/sse';
  }

  private async callMethod(method: string, params?: any): Promise<MCPResponse> {
    const body: MCPRequest = { method, params, id: Date.now() };
    const response = await axios.post<MCPResponse>(this.url, body);
    return response.data;
  }

  async initialize() { const res = await this.callMethod('initialize'); return res.result; }
  async listTools() { const res = await this.callMethod('tools/list'); return res.result?.tools || []; }

  async callTool(toolCall: MCPToolCall) {
    const res = await this.callMethod('tools/call', { name: toolCall.name, arguments: toolCall.arguments });
    if (res.error) throw new Error(res.error.message);
    return res.result?.content?.[0]?.text ?? null;
  }

  subscribeSSE(onMessage: (msg: any) => void, onError?: (err: any) => void) {
    const es = new EventSource(this.sseUrl);
    es.onmessage = (event) => {
      try { onMessage(JSON.parse(event.data)); } catch { console.error('Failed to parse SSE:', event.data); }
    };
    es.onerror = (err) => { console.error('SSE error:', err); if (onError) onError(err); es.close(); };
    return es;
  }
}
