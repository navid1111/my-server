import axios from 'axios';
import { generateTestcases } from './testcaseGenerator';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('generateTestcases', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    process.env.JUDGE0_BASE_URL = 'https://fake-judge0.com';
    process.env.JUDGE0_API_KEY = 'fake-key';
  });

  it('generates testcases for given inputs', async () => {
    // Mock POST response (submission)
    mockedAxios.post.mockResolvedValueOnce({
      data: { token: 'abc123' },
    });

    // Mock GET response (polling for result)
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        status: { id: 3 },
        stdout: 'output1\n',
      },
    });

    const sourceCode = 'print(input())';
    const languageId = 71;
    const inputSamples = ['input1'];

    const result = await generateTestcases(
      sourceCode,
      languageId,
      inputSamples,
    );

    expect(result).toEqual([{ input: 'input1', expected_output: 'output1' }]);
    expect(mockedAxios.post).toHaveBeenCalled();
    expect(mockedAxios.get).toHaveBeenCalled();
  });
});
