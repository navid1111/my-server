#!/usr/bin/env ts-node

/**
 * my-server - MCP HTTP Server with Judge0 support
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

import bodyParser from 'body-parser';
import EventEmitter from 'events';
import express, { Request, Response } from 'express';
import { tools } from './mcp/tools/index.js';

// Redirect console logs to stderr to avoid MCP protocol corruption
console.log = (...args: any[]) => process.stderr.write(args.join(' ') + '\n');
console.warn = (...args: any[]) =>
  process.stderr.write('[WARN] ' + args.join(' ') + '\n');
console.info = (...args: any[]) =>
  process.stderr.write('[INFO] ' + args.join(' ') + '\n');

// Patch process.stdout.write to redirect dotenv logs to stderr
const origStdoutWrite = process.stdout.write.bind(process.stdout);
process.stdout.write = function (chunk: any, ...args: any[]) {
  // If the chunk looks like a dotenv log, redirect to stderr
  if (typeof chunk === 'string' && chunk.startsWith('[dotenv@')) {
    return process.stderr.write(chunk, ...args);
  }
  return origStdoutWrite(chunk, ...args);
};

// Simple MCP HTTP wrapper
const app = express();
app.use(bodyParser.json());
const sseEmitter = new EventEmitter();

// MCP endpoint
app.post('/', async (req: Request, res: Response) => {
  const body = req.body as {
    method: string;
    params?: any;
    id?: string | number;
  };

  switch (body.method) {
    case 'initialize':
      // Initialize the MCP session
      return res.json({
        jsonrpc: '2.0',
        id: body.id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: 'my-server',
            version: '1.0.0',
          },
        },
      });

    case 'notifications/initialized':
      // Client acknowledges initialization
      return res.status(200).send();

    case 'ping':
      // Health check
      return res.json({
        jsonrpc: '2.0',
        id: body.id,
        result: {},
      });

    case 'tools/list':
      // List tools
      return res.json({
        jsonrpc: '2.0',
        id: body.id,
        result: {
          tools: Object.values(tools).map(tool => ({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema,
          })),
        },
      });

    case 'tools/call':
      // Call a tool
      const params = body.params || {};
      const name = params.name;
      const args = params.arguments || {};
      const tool = tools[name];

      if (!tool) {
        return res.status(400).json({
          jsonrpc: '2.0',
          id: body.id,
          error: {
            code: -32601,
            message: `Unknown tool: ${name}`,
          },
        });
      }

      try {
        const result = await tool.handler(args);
        return res.json({
          jsonrpc: '2.0',
          id: body.id,
          result: {
            content: [
              {
                type: 'text',
                text:
                  typeof result === 'string'
                    ? result
                    : JSON.stringify(result, null, 2),
              },
            ],
          },
        });
      } catch (err) {
        return res.status(500).json({
          jsonrpc: '2.0',
          id: body.id,
          error: {
            code: -32603,
            message: (err as Error).message,
          },
        });
      }

    default:
      return res.status(400).json({
        jsonrpc: '2.0',
        id: body.id,
        error: {
          code: -32601,
          message: `Unknown method: ${body.method}`,
        },
      });
  }
});

app.get('/sse', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  res.write(':ok\n\n');

  const onMessage = (msg: any) => res.write(`data:${JSON.stringify(msg)}\n\n`);
  sseEmitter.on('message', onMessage);

  req.on('close', () => {
    sseEmitter.off('message', onMessage);
    res.end();
  });
});
// Start HTTP server
const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;
app.listen(PORT, () => {
  console.error(
    `my-server MCP HTTP server running on http://localhost:${PORT}`,
  );
});
