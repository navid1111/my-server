import { z } from 'zod';
import { initializeDatabase, setupTables } from '../../utils/database.js';

export const initDatabaseTool = {
  name: 'initDatabase',
  description: 'Initialize the Neon PostgreSQL database connection and create tables for students and results',
  inputSchema: {
    type: 'object',
    properties: {
      connectionString: {
        type: 'string',
        description: 'Neon PostgreSQL connection string',
      },
    },
    required: ['connectionString'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      connectionString: z.string(),
    });
    const parsed = schema.parse(args);
    try {
      initializeDatabase(parsed.connectionString);
      await setupTables();
      
      return {
        content: [
          {
            type: 'text' as const,
            text: 'Database initialized successfully. Tables created: students, results',
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error initializing database: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
