import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const relatedTablesTool = {
  name: 'relatedTables',
  description: 'Show tables that are related to a given table through foreign key relationships. Use this to understand table relationships and plan multi-table queries.',
  inputSchema: {
    type: 'object',
    properties: {
      tableName: {
        type: 'string',
        description: 'Name of the table to find relationships for',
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
      
      // Find foreign keys FROM this table (tables this table references)
      const outgoingFKQuery = `
        SELECT
          kcu.column_name as local_column,
          ccu.table_name AS foreign_table,
          ccu.column_name AS foreign_column,
          tc.constraint_name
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
        ORDER BY ccu.table_name
      `;
      
      const outgoingFKs = await pool.query(outgoingFKQuery, [parsed.tableName]);
      
      // Find foreign keys TO this table (tables that reference this table)
      const incomingFKQuery = `
        SELECT
          tc.table_name as referencing_table,
          kcu.column_name as referencing_column,
          ccu.column_name AS local_column,
          tc.constraint_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND ccu.table_name = $1
          AND tc.table_schema = 'public'
        ORDER BY tc.table_name
      `;
      
      const incomingFKs = await pool.query(incomingFKQuery, [parsed.tableName]);
      
      // Build output
      let output = `Relationships for table: ${parsed.tableName}\n\n`;
      
      if (outgoingFKs.rows.length === 0 && incomingFKs.rows.length === 0) {
        output += 'No foreign key relationships found for this table.';
      } else {
        if (outgoingFKs.rows.length > 0) {
          output += `📤 Tables that ${parsed.tableName} references:\n`;
          outgoingFKs.rows.forEach(fk => {
            output += `  → ${fk.foreign_table}\n`;
            output += `     ${parsed.tableName}.${fk.local_column} → ${fk.foreign_table}.${fk.foreign_column}\n`;
          });
          output += '\n';
        }
        
        if (incomingFKs.rows.length > 0) {
          output += `📥 Tables that reference ${parsed.tableName}:\n`;
          incomingFKs.rows.forEach(fk => {
            output += `  ← ${fk.referencing_table}\n`;
            output += `     ${fk.referencing_table}.${fk.referencing_column} → ${parsed.tableName}.${fk.local_column}\n`;
          });
        }
      }
      
      // Get row counts for related tables
      const relatedTables = [
        ...new Set([
          ...outgoingFKs.rows.map(r => r.foreign_table),
          ...incomingFKs.rows.map(r => r.referencing_table)
        ])
      ];
      
      if (relatedTables.length > 0) {
        output += '\n📊 Related table sizes:\n';
        for (const table of relatedTables) {
          try {
            const countResult = await pool.query(`SELECT COUNT(*) as count FROM ${table}`);
            output += `  ${table}: ${countResult.rows[0].count} rows\n`;
          } catch (e) {
            output += `  ${table}: Unable to count\n`;
          }
        }
      }
      
      output += `\n💡 Tip: Use showColumns on related tables to see their structure, or seeEntries to view their data.`;
      
      return {
        content: [
          {
            type: 'text' as const,
            text: output,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error finding related tables: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
