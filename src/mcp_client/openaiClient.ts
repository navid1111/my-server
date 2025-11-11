import OpenAI from 'openai';
import { MCPClient } from '../mcp_client/mcpClient.js';

import { configDotenv } from 'dotenv';
configDotenv();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
const mcp = new MCPClient('http://localhost:8080');

type ToolInfo = { name: string };

function mapLanguageToJudge0Id(lang?: string | number): number | undefined {
  if (typeof lang === 'number') return lang;
  if (!lang) return undefined;
  const key = String(lang).toLowerCase();
  switch (key) {
    case 'python':
    case 'python3':
    case 'py':
      return 71; // Judge0 Python 3
    case 'cpp':
    case 'c++':
      return 54; // C++ (GCC 9.2.0)
    case 'javascript':
    case 'node':
    case 'js':
      return 63; // Node.js
    default:
      return undefined;
  }
}

function normalizeDecision(
  decision: any,
  available: ToolInfo[],
): { tool: string; args: Record<string, any> } {
  const availableNames = new Set(available.map(t => t.name));

  // Map alias -> real tool name
  const toolAlias: Record<string, string> = {
    generate_testcases: 'testcasegenerator',
  };

  let tool = decision?.tool;
  tool = toolAlias[tool] ?? tool;

  let args = decision?.arguments ?? {};

  // If targeting testcasegenerator, coerce arguments
  if (tool === 'testcasegenerator') {
    const sourceCode =
      args.sourceCode ?? args.code ?? args.program ?? args.script;
    const languageId =
      args.languageId ?? mapLanguageToJudge0Id(args.language ?? args.lang);
    // Accept either samples or testcases array (pick inputs)
    let samples: string[] | undefined = args.samples;
    if (!samples && Array.isArray(args.testcases)) {
      samples = args.testcases
        .map((t: any) => t?.input)
        .filter((x: any) => typeof x === 'string')
        .map((s: string) => s.replace(/\r?\n$/, '')); // trim trailing newline
    }
    args = { sourceCode, languageId, samples };
  }

  // Validate against available tools
  if (!availableNames.has(tool)) {
    throw new Error(
      `Selected tool "${tool}" is not available. Available: ${[
        ...availableNames,
      ].join(', ')}`,
    );
  }

  return { tool, args };
}

async function main() {
  await mcp.initialize();
  const tools = await mcp.listTools();
  console.log('Tools:', tools);

  const sse = mcp.subscribeSSE(msg => console.log('SSE event:', msg));

  const userInput = `
Please make a set of testcases for this Python code:
a=input("")
a=int(a)
print(a*a)
`;

  const toolDecisionPrompt = `
You are an agent that must choose only from these MCP tools: ${tools
    .map((t: ToolInfo) => t.name)
    .join(', ')}.
Return ONLY a compact JSON object:
{"tool":"<one of: ${tools
    .map((t: ToolInfo) => t.name)
    .join('|')}>","arguments":{...}}

If choosing "testcasegenerator", arguments MUST be:
{"sourceCode": string, "languageId": number, "samples": string[]}
`;

  const decisionResp = await openai.responses.create({
    model: 'gpt-5',
    input: toolDecisionPrompt + '\nUser request:\n"""' + userInput + '"""',
  });
  const aiOutput = decisionResp.output_text ?? '';
  console.log('GPT-5 decided tool & args:', aiOutput);

  let toolCall;
  try {
    toolCall = JSON.parse(aiOutput);
  } catch {
    console.error('Failed to parse GPT output:', aiOutput);
    sse.close();
    return;
  }

  // Normalize to real tool + correct arg schema
  const normalized = normalizeDecision(toolCall, tools as ToolInfo[]);

  // Basic arg validation for testcasegenerator
  if (
    normalized.tool === 'testcasegenerator' &&
    (!normalized.args.sourceCode ||
      !normalized.args.languageId ||
      !Array.isArray(normalized.args.samples))
  ) {
    throw new Error(
      'testcasegenerator requires { sourceCode, languageId, samples[] }',
    );
  }

  const toolResult = await mcp.callTool({
    name: normalized.tool,
    arguments: normalized.args,
  });
  console.log('MCP tool result:', toolResult);

  const finalResp = await openai.responses.create({
    model: 'gpt-5',
    input: `
User asked: """${userInput}"""
The MCP tool returned: """${toolResult}"""
Format a clear, concise response for the user.
`,
  });

  console.log('Final GPT-5 response:', finalResp.output_text);
  sse.close();
}

main().catch(console.error);
