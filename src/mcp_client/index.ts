import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import OpenAI from 'openai';
import readline from 'readline/promises';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not set');

class MCPClient {
  private mcp: Client;
  private openai: OpenAI;
  private transport: StdioClientTransport | null = null;
  private tools: any[] = [];

  constructor() {
    this.openai = new OpenAI({ apiKey: OPENAI_API_KEY });
    this.mcp = new Client({ name: 'mcp-client-cli', version: '1.0.0' });
  }

  async connectToServer(serverScriptPath: string) {
    const isJs = serverScriptPath.endsWith('.js');
    const isPy = serverScriptPath.endsWith('.py');
    if (!isJs && !isPy)
      throw new Error('Server script must be a .js or .py file');
    const command = isPy
      ? process.platform === 'win32'
        ? 'python'
        : 'python3'
      : process.execPath;

    this.transport = new StdioClientTransport({
      command,
      args: [serverScriptPath],
    });
    await this.mcp.connect(this.transport);

    const toolsResult = await this.mcp.listTools();
    this.tools = toolsResult.tools;
    console.log(
      'Connected to server with tools:',
      this.tools.map(({ name }: any) => name),
    );
  }

  async processQuery(query: string) {
    const toolDescriptions = this.tools
      .map((tool: any) => `${tool.name}: ${tool.description}`)
      .join('\n');

    const prompt = `
Available MCP tools:
${toolDescriptions}

User query:
${query}

Respond ONLY with a compact JSON object:
{"tool":"<tool name>","arguments":{...}}
`;

    const completion = await this.openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 512,
    });

    let toolCall;
    const content = completion.choices?.[0]?.message?.content;
    if (!content) {
      return 'OpenAI returned empty content.';
    }
    try {
      toolCall = JSON.parse(content);
    } catch {
      return 'Could not parse tool selection from OpenAI.';
    }

    if (!toolCall.tool || !toolCall.arguments) {
      return 'OpenAI did not select a valid tool.';
    }

    let result;
    try {
      result = await this.mcp.callTool({
        name: toolCall.tool,
        arguments: toolCall.arguments,
      });
    } catch (err: any) {
      return `Tool call failed: ${err.message}`;
    }

    const summaryPrompt = `
User asked: "${query}"
Tool "${toolCall.tool}" returned: "${result.content}"
Format a clear, concise response for the user.
`;

    const summary = await this.openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: summaryPrompt }],
      max_tokens: 256,
    });

    return summary.choices[0].message.content;
  }

  async chatLoop() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    try {
      console.log('\nMCP Client Started!');
      console.log("Type your queries or 'quit' to exit.");

      while (true) {
        const message = await rl.question('\nQuery: ');
        if (message.toLowerCase() === 'quit') break;
        const response = await this.processQuery(message);
        console.log('\n' + response);
      }
    } finally {
      rl.close();
    }
  }

  async cleanup() {
    await this.mcp.close();
  }
}

async function main() {
  if (process.argv.length < 3) {
    console.log('Usage: node index.ts <path_to_server_script>');
    return;
  }
  const mcpClient = new MCPClient();
  try {
    await mcpClient.connectToServer(process.argv[2]);
    await mcpClient.chatLoop();
  } finally {
    await mcpClient.cleanup();
    process.exit(0);
  }
}

main();
