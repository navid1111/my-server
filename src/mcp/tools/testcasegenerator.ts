/**
 * Testcasegenerator Tool
 *
 * Generates test case
 */

import { z } from 'zod';
import { generateTestcases } from '../../utils/testcaseGenerator.js';
import type { Tool } from './index.js';

/**
 * Input schema for testcasegenerator
 */
const testcasegeneratorInputSchema = z.object({
  sourceCode: z.string().describe('The current working source code'),
  languageId: z.number().describe('Judge0 language ID'),
  samples: z
    .array(z.string())
    .describe('Sample inputs for the testcase generator'),
});

/**
 * Testcasegenerator tool implementation
 */
export const testcasegeneratorTool: Tool = {
  name: 'testcasegenerator',
  description: 'Generates test case',
  inputSchema: {
    type: 'object',
    properties: {
      sourceCode: { type: 'string' },
      languageId: { type: 'number' },
      samples: { type: 'array', items: { type: 'string' } },
      // TODO: Define JSON Schema properties matching zod schema above
      // Example:
      // message: {
      //   type: 'string',
      //   description: 'The message to process',
      // },
    },
    required: ['sourceCode', 'languageId', 'samples'], // TODO: Add required field names
  },
  handler: async (args: unknown) => {
    // Validate and parse input
    const input = testcasegeneratorInputSchema.parse(args);
    const testcases = await generateTestcases(
      input.sourceCode,
      input.languageId,
      input.samples,
    );

    // TODO: Implement your tool logic here
    // Example:
    // const result = processMessage(input.message);
    // return { content: [{ type: 'text', text: result }] };

    // Log input for debugging (remove this in production)
   

    return {
      content: [
        {
          type: 'application.json',
          text: JSON.stringify(testcases, null, 2),
        },
      ],
    };
  },
};
