import { jest } from '@jest/globals';

// Mock OpenAI
const mockCreate = jest.fn<any>();
const mockOpenAI = jest.fn().mockImplementation(() => ({
  chat: { completions: { create: mockCreate } },
}));

jest.mock('openai', () => ({
  __esModule: true,
  default: mockOpenAI,
}));

// Mock MCPClient
class MockMCPClient {
  constructor(public url: string) {}
  initialize = jest.fn<() => Promise<Record<string, any>>>().mockResolvedValue({});
  listTools = jest.fn<() => Promise<Array<{ name: string }>>>().mockResolvedValue([{ name: 'judge0' }]);
  callTool = jest.fn<() => Promise<Array<{ input: string; expected_output: string }>>>().mockResolvedValue([
    { input: '2', expected_output: '4' },
    { input: '5', expected_output: '25' },
  ]);
}

jest.mock('./mcpClient', () => ({
  MCPClient: MockMCPClient,
}));

// Import AFTER mocks are set up
import { generateTestcasesFromPrompt } from './openaiClient';

describe('generateTestcasesFromPrompt', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              code: 'print(int(input())**2)',
              inputs: ['2', '5'],
            }),
          },
        },
      ],
    } as any);
  });

  it('should parse prompt, call judge0 tool, and return testcases', async () => {
    const prompt =
      'Write Python code to square a number and generate testcases for inputs 2 and 5.';
    const result = await generateTestcasesFromPrompt(prompt);

    expect(mockCreate).toHaveBeenCalledWith({
      model: 'gpt-4.1-mini',
      messages: expect.any(Array),
    });
    expect(result).toEqual([
      { input: '2', expected_output: '4' },
      { input: '5', expected_output: '25' },
    ]);
  });

  it('throws if judge0 tool is missing', async () => {
    MockMCPClient.prototype.listTools.mockResolvedValueOnce([{ name: 'echo' }] as any);
    await expect(generateTestcasesFromPrompt('prompt')).rejects.toThrow(
      'Judge0 tool not found on MCP server',
    );
  });

  it('throws if OpenAI returns invalid JSON', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'not json' } }],
    } as any);
    await expect(generateTestcasesFromPrompt('prompt')).rejects.toThrow(
      'OpenAI did not return valid JSON',
    );
  });
});