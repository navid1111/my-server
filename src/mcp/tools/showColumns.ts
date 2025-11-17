import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const showColumnsTool = {
  name: 'showColumns',
  description: 'Show detailed information about columns in a specific table including data types, constraints, and descriptions. Use this to understand the structure of a table before querying it.',
  inputSchema: {
    type: 'object',
    properties: {
      tableName: {
        type: 'string',
        description: 'Name of the table to inspect',
      },
    },
    required: ['tableName'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      tableName: z.string(),
    });
    const parsed = schema.parse(args);
    
    try {
      const pool = getPool();
      
      // Get column information
      const columnsQuery = `
        SELECT 
          column_name,
          data_type,
          character_maximum_length,
          is_nullable,
          column_default,
          ordinal_position
        FROM information_schema.columns
        WHERE table_schema = 'public' 
          AND table_name = $1
        ORDER BY ordinal_position
      `;
      
      const columnsResult = await pool.query(columnsQuery, [parsed.tableName]);
      
      if (columnsResult.rows.length === 0) {
        // Check if table exists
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
      }
      
      // Get primary key information
      const pkQuery = `
        SELECT 
          c.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.constraint_column_usage AS ccu 
          USING (constraint_schema, constraint_name)
        JOIN information_schema.columns AS c 
          ON c.table_schema = tc.constraint_schema
          AND tc.table_name = c.table_name 
          AND ccu.column_name = c.column_name
        WHERE constraint_type = 'PRIMARY KEY' 
          AND tc.table_name = $1
          AND tc.table_schema = 'public'
      `;
      
      const pkResult = await pool.query(pkQuery, [parsed.tableName]);
      const primaryKeys = pkResult.rows.map(r => r.column_name);
      
      // Get foreign key information
      const fkQuery = `
        SELECT
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_name = $1
          AND tc.table_schema = 'public'
      `;
      
      const fkResult = await pool.query(fkQuery, [parsed.tableName]);
      const foreignKeys = new Map(
        fkResult.rows.map(r => [
          r.column_name,
          `${r.foreign_table_name}.${r.foreign_column_name}`
        ])
      );
      
      // Build column descriptions
      const columnDetails = columnsResult.rows.map(col => {
        const parts = [`${col.column_name}`];
        
        // Data type
        let dataType = col.data_type;
        if (col.character_maximum_length) {
          dataType += `(${col.character_maximum_length})`;
        }
        parts.push(`Type: ${dataType}`);
        
        // Nullable
        parts.push(col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL');
        
        // Primary key
        if (primaryKeys.includes(col.column_name)) {
          parts.push('PRIMARY KEY');
        }
        
        // Foreign key
        if (foreignKeys.has(col.column_name)) {
          parts.push(`REFERENCES ${foreignKeys.get(col.column_name)}`);
        }
        
        // Default value
        if (col.column_default) {
          parts.push(`Default: ${col.column_default}`);
        }
        
        return `  ${parts[0]}\n    ${parts.slice(1).join(' | ')}`;
      });
      
      // Get row count
      const countResult = await pool.query(`SELECT COUNT(*) as count FROM ${parsed.tableName}`);
      const rowCount = countResult.rows[0].count;
      
      const summary = `Table: ${parsed.tableName}
Rows: ${rowCount}
Columns: ${columnsResult.rows.length}

Column Details:
${columnDetails.join('\n\n')}`;
      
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
            text: `Error showing columns: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
