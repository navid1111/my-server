import axios from 'axios';
import { MCPClient } from './mcpClient';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('MCPClient', () => {
  const serverUrl = 'http://localhost:8080';
  let client: MCPClient;

  beforeEach(() => {
    client = new MCPClient(serverUrl);
    jest.clearAllMocks();
  });

  it('should initialize and return server info', async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: {
        jsonrpc: '2.0',
        id: 123,
        result: { serverInfo: { name: 'my-server', version: '1.0.0' } },
      },
    } as any);

    const result = await client.initialize();
    expect(result).toEqual({
      serverInfo: { name: 'my-server', version: '1.0.0' },
    });
    expect(mockedAxios.post).toHaveBeenCalledWith(
      serverUrl,
      expect.objectContaining({ method: 'initialize' }),
    );
  });

  it('should list tools', async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: {
        jsonrpc: '2.0',
        id: 456,
        result: { tools: [{ name: 'echo' }, { name: 'testcasegenerator' }] },
      },
    } as any);

    const tools = await client.listTools();
    expect(tools).toEqual([{ name: 'echo' }, { name: 'testcasegenerator' }]);
    expect(mockedAxios.post).toHaveBeenCalledWith(
      serverUrl,
      expect.objectContaining({ method: 'tools/list' }),
    );
  });

  it('should call a tool and return result', async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: {
        jsonrpc: '2.0',
        id: 789,
        result: { content: [{ text: 'Echoed message' }] },
      },
    } as any);

    const result = await client.callTool({
      name: 'echo',
      arguments: { message: 'hello' },
    });
    expect(result).toBe('Echoed message');
    expect(mockedAxios.post).toHaveBeenCalledWith(
      serverUrl,
      expect.objectContaining({
        method: 'tools/call',
        params: { name: 'echo', arguments: { message: 'hello' } },
      }),
    );
  });

  it('should throw error if tool call returns error', async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: {
        jsonrpc: '2.0',
        id: 101,
        error: { code: -32601, message: 'Unknown method' },
      },
    } as any);

    await expect(client.callTool({ name: 'unknown' })).rejects.toThrow(
      'Unknown method',
    );
  });
});
