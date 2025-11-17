import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const queryTableTool = {
  name: 'queryTable',
  description: 'Execute a custom SELECT query on a table with WHERE conditions, aggregations, and grouping. Use this to get specific data insights and summaries.',
  inputSchema: {
    type: 'object',
    properties: {
      tableName: {
        type: 'string',
        description: 'Name of the table to query',
      },
      columns: {
        type: 'array',
        items: {
          type: 'string',
        },
        description: 'Columns to select (use "*" for all, or specific columns, or aggregations like "COUNT(*)", "AVG(score)")',
      },
      where: {
        type: 'string',
        description: 'WHERE clause condition (e.g., "age > 18 AND status = \'active\'"). Optional.',
      },
      groupBy: {
        type: 'array',
        items: {
          type: 'string',
        },
        description: 'Columns to group by (for aggregations). Optional.',
      },
      orderBy: {
        type: 'string',
        description: 'Column to order by. Optional.',
      },
      orderDirection: {
        type: 'string',
        description: 'Order direction: "asc" or "desc". Default: "asc"',
      },
      limit: {
        type: 'number',
        description: 'Maximum number of rows to return. Default: 50, Max: 1000',
      },
    },
    required: ['tableName', 'columns'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      tableName: z.string(),
      columns: z.array(z.string()),
      where: z.string().optional(),
      groupBy: z.array(z.string()).optional(),
      orderBy: z.string().optional(),
      orderDirection: z.enum(['asc', 'desc']).optional(),
      limit: z.number().optional(),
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
      
      // Build query
      const columns = parsed.columns.join(', ');
      let query = `SELECT ${columns} FROM ${parsed.tableName}`;
      
      if (parsed.where) {
        query += ` WHERE ${parsed.where}`;
      }
      
      if (parsed.groupBy && parsed.groupBy.length > 0) {
        query += ` GROUP BY ${parsed.groupBy.join(', ')}`;
      }
      
      if (parsed.orderBy) {
        const direction = (parsed.orderDirection || 'asc').toUpperCase();
        query += ` ORDER BY ${parsed.orderBy} ${direction}`;
      }
      
      const limit = Math.min(parsed.limit || 50, 1000);
      query += ` LIMIT ${limit}`;
      
      const result = await pool.query(query);
      
      if (result.rows.length === 0) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `No results found for query on table "${parsed.tableName}".`,
            },
          ],
        };
      }
      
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
      
      const summary = `Query Results (${result.rows.length} rows):

${table}

Query executed:
${query}`;
      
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
            text: `Error executing query: ${error instanceof Error ? error.message : String(error)}\n\nMake sure your SQL syntax is correct and column names are valid.`,
          },
        ],
        isError: true,
      };
    }
  },
};
