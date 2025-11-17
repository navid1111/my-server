import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const seeEntriesTool = {
  name: 'seeEntries',
  description: 'View sample entries from a table. Returns a specified number of rows with all columns. Use this to understand the actual data in a table.',
  inputSchema: {
    type: 'object',
    properties: {
      tableName: {
        type: 'string',
        description: 'Name of the table to query',
      },
      limit: {
        type: 'number',
        description: 'Number of rows to return (default: 10, max: 100)',
      },
      offset: {
        type: 'number',
        description: 'Number of rows to skip (default: 0)',
      },
      columns: {
        type: 'array',
        items: {
          type: 'string',
        },
        description: 'Specific columns to show (optional, shows all if not specified)',
      },
      orderBy: {
        type: 'string',
        description: 'Column name to order by (optional)',
      },
      orderDirection: {
        type: 'string',
        description: 'Order direction: "asc" or "desc" (default: "asc")',
      },
    },
    required: ['tableName'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      tableName: z.string(),
      limit: z.number().optional(),
      offset: z.number().optional(),
      columns: z.array(z.string()).optional(),
      orderBy: z.string().optional(),
      orderDirection: z.enum(['asc', 'desc']).optional(),
    });
    const parsed = schema.parse(args);
    
    try {
      const pool = getPool();
      
      // Validate table exists
      const tableCheck = await pool.query(
        `SELECT table_name FROM information_schema.tables 
         WHERE table_schema = 'public' AND table_name = $1`,
        [parsed.tableName]
      );
      
      if (tableCheck.rows.length === 0) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Table "${parsed.tableName}" does not exist. Use showTables to see available tables.`,
            },
          ],
          isError: true,
        };
      }
      
      // Validate columns if specified
      if (parsed.columns && parsed.columns.length > 0) {
        const columnsCheck = await pool.query(
          `SELECT column_name FROM information_schema.columns 
           WHERE table_schema = 'public' AND table_name = $1`,
          [parsed.tableName]
        );
        const validColumns = columnsCheck.rows.map(r => r.column_name);
        const invalidColumns = parsed.columns.filter(c => !validColumns.includes(c));
        
        if (invalidColumns.length > 0) {
          return {
            content: [
              {
                type: 'text' as const,
                text: `Invalid columns: ${invalidColumns.join(', ')}\nAvailable columns: ${validColumns.join(', ')}`,
              },
            ],
            isError: true,
          };
        }
      }
      
      // Build query
      const limit = Math.min(parsed.limit || 10, 100);
      const offset = parsed.offset || 0;
      const columns = parsed.columns && parsed.columns.length > 0 
        ? parsed.columns.join(', ') 
        : '*';
      
      let query = `SELECT ${columns} FROM ${parsed.tableName}`;
      
      if (parsed.orderBy) {
        const direction = (parsed.orderDirection || 'asc').toUpperCase();
        query += ` ORDER BY ${parsed.orderBy} ${direction}`;
      }
      
      query += ` LIMIT ${limit} OFFSET ${offset}`;
      
      const result = await pool.query(query);
      
      if (result.rows.length === 0) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `No entries found in table "${parsed.tableName}".`,
            },
          ],
        };
      }
      
      // Get total count
      const countResult = await pool.query(`SELECT COUNT(*) as count FROM ${parsed.tableName}`);
      const totalRows = countResult.rows[0].count;
      
      // Format output
      const columnNames = Object.keys(result.rows[0]);
      const maxWidths = columnNames.map(col => {
        const headerWidth = col.length;
        const dataWidth = Math.max(...result.rows.map(row => 
          String(row[col] ?? 'NULL').length
        ));
        return Math.max(headerWidth, dataWidth, 3);
      });
      
      // Build table header
      const header = columnNames.map((col, i) => 
        col.padEnd(maxWidths[i])
      ).join(' | ');
      
      const separator = maxWidths.map(w => '-'.repeat(w)).join('-+-');
      
      // Build table rows
      const rows = result.rows.map(row => 
        columnNames.map((col, i) => {
          const value = row[col] === null ? 'NULL' : String(row[col]);
          return value.padEnd(maxWidths[i]);
        }).join(' | ')
      );
      
      const table = `${header}\n${separator}\n${rows.join('\n')}`;
      
      const summary = `Table: ${parsed.tableName}
Showing rows ${offset + 1} to ${offset + result.rows.length} of ${totalRows} total

${table}

💡 Tip: Use "columns" parameter to select specific columns, or "orderBy" to sort results.`;
      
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
            text: `Error viewing entries: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
