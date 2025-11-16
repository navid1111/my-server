#!/usr/bin/env node

/**
 * Test script to call the echo tool in your MCP server
 */

import { spawn } from 'child_process';
import { promisify } from 'util';
import { setTimeout } from 'timers/promises';

// MCP uses stdio to communicate
async function callEchoTool(message: string): Promise<any> {
  return new Promise((resolve, reject) => {
    // In a real implementation, you'd communicate with the server via stdio
    // The server would receive JSON-RPC requests via stdin and respond via stdout
    
    const server = spawn('node', ['dist/stdio-server.js'], {
      stdio: ['pipe', 'pipe', 'pipe'],
      cwd: __dirname
    });

    // Set up timeout to prevent hanging
    const timeout = setTimeout(5000).then(() => {
      server.kill();
      reject(new Error('Timeout waiting for server response'));
    });

    let responseReceived = false;

    server.stdout?.on('data', (data) => {
      console.error('[SERVER STDOUT]', data.toString());
      
      // Look for the MCP protocol response
      const output = data.toString();
      if (output.includes('{"jsonrpc":"2.0"') && !responseReceived) {
        try {
          const response = JSON.parse(output.trim());
          responseReceived = true;
          clearTimeout(timeout as any);
          server.kill();
          resolve(response);
        } catch (e) {
          console.error('Error parsing server response:', e);
        }
      }
    });

    server.stderr?.on('data', (data) => {
      console.error('[SERVER STDERR]', data.toString());
    });

    server.on('error', (err) => {
      console.error('Server error:', err);
      reject(err);
    });

    // Send the echo tool request after a short delay to allow server to initialize
    setTimeout(100).then(() => {
      const request = {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "echo",
          arguments: {
            message: message
          }
        }
      };

      console.log('Sending request to server:', JSON.stringify(request));
      server.stdin?.write(JSON.stringify(request) + '\n');
    });
  });
}

// Test the echo tool
async function testEcho() {
  console.log('Testing echo tool with message: "hello"');
  try {
    const result = await callEchoTool('hello');
    console.log('Echo tool result:', result);
  } catch (error) {
    console.error('Error calling echo tool:', error);
  }
}

// Only run if this file is executed directly
if (require.main === module) {
  testEcho();
}