#!/usr/bin/env node

/**
 * Direct test of the echo tool handler without going through MCP protocol
 */

import { echoTool } from './src/mcp/tools/echo.js';

async function testEchoDirectly() {
  console.log('Testing echo tool handler directly...');
  
  try {
    const result = await echoTool.handler({ message: 'hello' });
    console.log('Echo tool result:', result);
    
    // Verify the structure of the result
    if (result && typeof result === 'object' && result.echoed === 'hello') {
      console.log('✅ Echo tool works correctly!');
    } else {
      console.log('❌ Echo tool did not return expected result');
    }
  } catch (error) {
    console.error('❌ Error calling echo tool:', error);
  }
}

// Run the test
testEchoDirectly();