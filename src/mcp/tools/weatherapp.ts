/**
 * Weatherapp Tool
 *
 * Weatherapp tool
 */

import { z } from 'zod';
import type { Tool } from './index.js';

/**
 * Input schema for weatherapp
 */
const weatherappInputSchema = z.object({
  message:z.string()
  // TODO: Define your input parameters here
  // Example:
  // message: z.string().describe('The message to process'),
});

/**
 * Weatherapp tool implementation
 */
export const weatherappTool: Tool = {
  name: 'weatherapp',
  description: 'Weatherapp tool',
  inputSchema: {
    type: 'object',
    properties: {

      message:{
        type:'string'
      }
      // TODO: Define JSON Schema properties matching zod schema above
      // Example:
      // message: {
      //   type: 'string',
      //   description: 'The message to process',
      // },
    },
    required: [], // TODO: Add required field names
  },
  handler: async (args: unknown) => {
    // Validate and parse input
    const input = weatherappInputSchema.parse(args);
    let result = 'The weather is good today in '+input;
    

    // TODO: Implement your tool logic here
    // Example:
    // const result = processMessage(input.message);
    // return { content: [{ type: 'text', text: result }] };

    // Log input for debugging (remove this in production)


    return {
      content: [
        {
          type: 'text',
          text: `${result}`,
        },
      ],
    };
  },
};
