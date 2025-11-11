// src/mcp_openai_client/testClient.ts
import OpenAI from "openai";
import { MCPClient } from "./mcpClient.js";
import { configDotenv } from "dotenv";
configDotenv()

async function main() {
  // OpenAI client
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  // MCP client pointing to your local server
  const mcp = new MCPClient("http://localhost:8080");

  // Initialize MCP server
  const serverInfo = await mcp.initialize();
  console.log("MCP Server info:", serverInfo);

  // List tools available
  const tools = await mcp.listTools();
  console.log("Available MCP tools:", tools);

  // Example 1: Call echo tool
  const echoResult = await mcp.callTool({
    name: "echo",
    arguments: { message: "Hello from MCP via OpenAI client" },
  });
  console.log("Echo tool result:", echoResult);

  // Example 2: Call testcasegenerator tool
  const testcases = await mcp.callTool({
    name: "testcasegenerator",
    arguments: {
      sourceCode: `a=input("")
a=int(a)
print(a*a)`,
      languageId: 71,
      samples: ["2"],
    },
  });
  console.log("Test case tool result:", testcases);

  // Example 3: Send MCP output to GPT-5 for explanation
  const resp = await openai.responses.create({
    model: "gpt-5",
    input: `I rolled a dice using my MCP tool. Result: ${echoResult}. Generate a friendly explanation for the user.`,
  });

  console.log("OpenAI GPT-5 explanation:", resp.output_text);
}

main().catch(console.error);
