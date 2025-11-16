#!/usr/bin/env node

/**
 * my-server - MCP Stdio Server for Claude Desktop
 */

// Load environment variables manually to avoid stdout pollution
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

// Custom .env loader that doesn't pollute stdout
const envPath = join(process.cwd(), '.env');
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmedLine = line.trim();
    if (trimmedLine && !trimmedLine.startsWith('#')) {
      const [key, ...valueParts] = trimmedLine.split('=');
      if (key && valueParts.length > 0) {
        const value = valueParts.join('=').trim();
        // Remove quotes if present
        const cleanValue = value.replace(/^["']|["']$/g, '');
        process.env[key.trim()] = cleanValue;
      }
    }
  });
}

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { tools } from './mcp/tools/index.js';

// Redirect all console output to stderr to prevent MCP protocol corruption
console.log = (...args: any[]) =>
  process.stderr.write('[LOG] ' + args.join(' ') + '\n');
console.warn = (...args: any[]) =>
  process.stderr.write('[WARN] ' + args.join(' ') + '\n');
console.info = (...args: any[]) =>
  process.stderr.write('[INFO] ' + args.join(' ') + '\n');
console.error = (...args: any[]) =>
  process.stderr.write('[ERROR] ' + args.join(' ') + '\n');

// Create the server
const server = new Server(
  {
    name: 'my-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

// Handle tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: Object.values(tools).map(tool => {
      const inputSchema = tool.inputSchema as any;
      return {
        name: tool.name,
        description: tool.description,
        inputSchema: {
          type: inputSchema.type || 'object',
          properties: inputSchema.properties || {},
          required: inputSchema.required || [],
        },
      };
    }),
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async request => {
  const { name, arguments: args } = request.params;
  const tool = tools[name];

  if (!tool) {
    throw new Error(`Unknown tool: ${name}`);
  }

  try {
    const result = await tool.handler(args || {});
    
    // If result already has content array, return it directly
    if (result && typeof result === 'object' && 'content' in result) {
      return result;
    }
    
    // Otherwise wrap in content
    return {
      content: [
        {
          type: 'text',
          text:
            typeof result === 'string'
              ? result
              : JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    console.error(`Tool ${name} failed:`, error);
    throw error;
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP Stdio server started successfully');
}

main().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
