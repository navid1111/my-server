import { MCPClient } from './mcpClient.js';

async function main() {
  const client = new MCPClient('http://localhost:8080');

  // Test initialize
  const info = await client.initialize();
  console.log('Server info:', info);

  // Test listTools
  const tools = await client.listTools();
  console.log('Available tools:', tools);

  // Test echo tool
  const echoResult = await client.callTool({
    name: 'echo',
    arguments: { message: 'hello from client' },
  });

  const testcases = await client.callTool({
    name: 'testcasegenerator',
    arguments: {
      sourceCode: `a=input("")
a=int(a)
print(a*a)`,
      languageId: 71,
      samples: ['2'], // <-- change from inputSamples to samples
    },
  });
  console.log('test case  tool result:', testcases);
  console.log(echoResult);
}

main().catch(console.error);
