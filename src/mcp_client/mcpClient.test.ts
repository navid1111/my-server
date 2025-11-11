import { MCPClient } from './mcpClient';

describe('MCPClient', () => {
  const client = new MCPClient('http://localhost:8080');

  it('should initialize and return server info', async () => {
    const info = await client.initialize();
    expect(info).toHaveProperty('serverInfo');
    expect(info.serverInfo).toHaveProperty('name', 'my-server');
  });

  it('should list tools', async () => {
    const tools = await client.listTools();
    expect(Array.isArray(tools)).toBe(true);
    expect(tools.some((t: { name: string }) => t.name === 'echo')).toBe(true);
  });

  it('should call echo tool and return result', async () => {
    const result = await client.callTool({
      name: 'echo',
      arguments: { message: 'hello' },
    });
    expect(result).toContain('hello');
  });
});
