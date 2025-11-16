import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const getStudentsTool = {
  name: 'getStudents',
  description: 'Get a list of all students in the database',
  inputSchema: {
    type: 'object',
    properties: {
      limit: {
        type: 'number',
        description: 'Maximum number of students to return (default: 50)',
      },
    },
    required: [],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      limit: z.number().optional(),
    });
    const parsed = schema.parse(args);
    try {
      const pool = getPool();
      const limit = parsed.limit || 50;
      
      const result = await pool.query(
        'SELECT * FROM students ORDER BY id LIMIT $1',
        [limit]
      );
      
      if (result.rows.length === 0) {
        return {
          content: [
            {
              type: 'text' as const,
              text: 'No students found in the database',
            },
          ],
        };
      }
      
      const studentList = result.rows.map(s => 
        `ID: ${s.id} | Name: ${s.name} | Email: ${s.email} | Grade: ${s.grade_level || 'N/A'}`
      ).join('\n');
      
      return {
        content: [
          {
            type: 'text' as const,
            text: `Found ${result.rows.length} students:\n\n${studentList}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error getting students: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
