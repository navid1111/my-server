import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config({ debug: false }); // load .env variables

export interface Testcase {
  input: string;
  expected_output: string;
}

/**
 * Generate testcases by running correct code on Judge0 API
 * @param sourceCode - the correct working code
 * @param languageId - Judge0 language ID (e.g. 54 for C++, 71 for Python3)
 * @param inputSamples - array of input strings
 */
export async function generateTestcases(
  sourceCode: string,
  languageId: number,
  inputSamples: string[],
): Promise<Testcase[]> {
  try {
    const JUDGE0_BASE_URL = process.env.JUDGE0_BASE_URL;
    const JUDGE0_API_KEY = process.env.JUDGE0_API_KEY;

    console.error('Judge0 Config:', { 
      hasBaseUrl: !!JUDGE0_BASE_URL, 
      hasApiKey: !!JUDGE0_API_KEY 
    });

    if (!JUDGE0_BASE_URL || !JUDGE0_API_KEY) {
      throw new Error('Missing Judge0 credentials in .env');
    }

    const testcases: Testcase[] = [];

    for (const input of inputSamples) {
      console.error(`Processing input: ${input}`);
      
      // 1️⃣ Create submission
      const postResponse = await axios.post(
        `${JUDGE0_BASE_URL}/submissions`,
        {
          source_code: sourceCode,
          language_id: languageId,
          stdin: input,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-RapidAPI-Key': JUDGE0_API_KEY,
            'X-RapidAPI-Host': new URL(JUDGE0_BASE_URL).host,
          },
          params: {
            base64_encoded: 'false',
            wait: 'false', // async
          },
        },
      );

      const submission = postResponse.data;
      const token: string = submission.token;
      console.error(`Submission token: ${token}`);
      
      let output: string | null = null;

      // 2️⃣ Poll for result
      const maxAttempts = 15;
      let attempts = 0;
      while (!output && attempts < maxAttempts) {
        const getResponse = await axios.get(
          `${JUDGE0_BASE_URL}/submissions/${token}`,
          {
            headers: {
              'X-RapidAPI-Key': JUDGE0_API_KEY,
              'X-RapidAPI-Host': new URL(JUDGE0_BASE_URL).host,
            },
            params: {
              base64_encoded: 'false',
              fields: '*',
            },
          },
        );

        const result = getResponse.data;
        console.error(`Poll attempt ${attempts + 1}, status: ${result.status.id}`);
        
        if (result.status.id >= 3) {
          output = result.stdout?.trim() || result.stderr || 'No output';
          console.error(`Got output: ${output}`);
        } else {
          await new Promise(resolve => setTimeout(resolve, 1500));
          attempts++;
        }
      }

      if (!output) {
        output = 'Timeout or no output';
      }

      testcases.push({
        input: input.trim(),
        expected_output: output,
      });
    }

    console.error(`Generated ${testcases.length} testcases`);
    return testcases;
    
  } catch (error) {
    console.error('Error in generateTestcases:', error);
    if (axios.isAxiosError(error)) {
      console.error('Axios error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
    }
    throw error;
  }
}