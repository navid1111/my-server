import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const showTablesTool = {
  name: 'showTables',
  description: 'List all tables in the database. Use this to discover what tables exist before querying them.',
  inputSchema: {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'Optional: Filter tables by name pattern (e.g., "user" will match "users", "user_profiles", etc.)',
      },
    },
    required: [],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      pattern: z.string().optional(),
    });
    const parsed = schema.parse(args);
    
    try {
      const pool = getPool();
      
      // Query to get all tables in the database
      const query = `
        SELECT 
          table_name,
          table_type
        FROM information_schema.tables
        WHERE table_schema = 'public'
        ORDER BY table_name
      `;
      
      const result = await pool.query(query);
      
      if (result.rows.length === 0) {
        return {
          content: [
            {
              type: 'text' as const,
              text: 'No tables found in the database.',
            },
          ],
        };
      }
      
      // Filter by pattern if provided
      let tables = result.rows;
      if (parsed.pattern) {
        const patternLower = parsed.pattern.toLowerCase();
        tables = tables.filter(t => 
          t.table_name.toLowerCase().includes(patternLower)
        );
        
        if (tables.length === 0) {
          return {
            content: [
              {
                type: 'text' as const,
                text: `No tables found matching pattern "${parsed.pattern}". Available tables:\n\n` +
                      result.rows.map(t => `  - ${t.table_name}`).join('\n'),
              },
            ],
          };
        }
      }
      
      const tableList = tables.map(t => 
        `  - ${t.table_name} (${t.table_type})`
      ).join('\n');
      
      const summary = parsed.pattern 
        ? `Found ${tables.length} table(s) matching "${parsed.pattern}":\n\n${tableList}`
        : `Found ${tables.length} table(s) in the database:\n\n${tableList}`;
      
      return {
        content: [
          {
            type: 'text' as const,
            text: summary,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error listing tables: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
