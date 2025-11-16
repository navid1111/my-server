# My MCP Server

A Model Context Protocol (MCP) server with Judge0 integration for generating test cases.

## Features

- **Echo Tool**: Simple echo functionality
- **Test Case Generator**: Generates test cases using Judge0 API
- **Weather App**: Weather information tool
- **Dual Mode**: Supports both HTTP and stdio protocols

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Build the project:

   ```bash
   npm run build
   ```

3. Create a `.env` file with your Judge0 credentials:
   ```env
   JUDGE0_BASE_URL=https://your-judge0-instance.com
   JUDGE0_API_KEY=your-api-key
   OPENAI_API_KEY=your-openai-key
   PORT=8080
   ```

## Usage

### For Claude Desktop (stdio mode)

1. Update your Claude Desktop configuration file (usually at `%APPDATA%\Claude\claude_desktop_config.json`):

   ```json
   {
     "mcpServers": {
       "my-server": {
         "command": "node",
         "args": ["E:/mcp-test/my-server/dist/stdio-server.js"],
         "env": {}
       }
     }
   }
   ```

2. Restart Claude Desktop

### For HTTP clients

1. Start the HTTP server:

   ```bash
   npm run start
   ```

2. The server will be available at `http://localhost:8080`

## Tools

### echo

Simple echo tool that returns the input message.

### testcasegenerator

Generates test cases using Judge0 API.

### weatherapp

Weather information tool.

## Configuration for Claude Desktop

Make sure to use the stdio server (`dist/stdio-server.js`) for Claude Desktop, not the HTTP server.

## Available Tools

### echo

Echoes back the provided message.

**Input:**

```json
{
  "message": "Hello, world!"
}
```

**Output:**

```json
{
  "echoed": "Hello, world!",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Adding New Tools

To add a new tool:

1. Create a new file in `src/mcp/tools/` (e.g., `myTool.ts`)
2. Define your tool with name, description, inputSchema, and handler
3. Export the tool from `src/mcp/tools/index.ts`

Example:

```typescript
// src/mcp/tools/myTool.ts
import { z } from 'zod';

export const myTool = {
  name: 'myTool',
  description: 'Description of what the tool does',
  inputSchema: {
    type: 'object',
    properties: {
      input: {
        type: 'string',
        description: 'Input parameter description',
      },
    },
    required: ['input'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      input: z.string(),
    });
    const parsed = schema.parse(args);

    // Your tool logic here
    return { result: parsed.input };
  },
};
```

## Project Structure

```
my-server/
├── src/
│   ├── server.ts           # Main server entry point
│   └── mcp/
│       └── tools/
│           ├── index.ts    # Tool registry
│           └── echo.ts     # Echo tool implementation
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT
