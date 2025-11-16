import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const getStudentResultsTool = {
  name: 'getStudentResults',
  description: 'Get all exam results for a specific student',
  inputSchema: {
    type: 'object',
    properties: {
      studentId: {
        type: 'number',
        description: 'Student ID',
      },
    },
    required: ['studentId'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      studentId: z.number(),
    });
    const parsed = schema.parse(args);
    try {
      const pool = getPool();
      
      // Get student info
      const studentResult = await pool.query(
        'SELECT * FROM students WHERE id = $1',
        [parsed.studentId]
      );
      
      if (studentResult.rows.length === 0) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Student with ID ${parsed.studentId} not found`,
            },
          ],
          isError: true,
        };
      }
      
      const student = studentResult.rows[0];
      
      // Get all results
      const resultsQuery = await pool.query(
        `SELECT * FROM results 
         WHERE student_id = $1 
         ORDER BY exam_date DESC, subject`,
        [parsed.studentId]
      );
      
      if (resultsQuery.rows.length === 0) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `No results found for ${student.name}`,
            },
          ],
        };
      }
      
      // Calculate average
      const average = resultsQuery.rows.reduce((sum, r) => sum + parseFloat(r.score), 0) / resultsQuery.rows.length;
      
      const resultsList = resultsQuery.rows.map(r => 
        `${r.subject}: ${r.score} (${r.exam_type || 'N/A'}) - ${r.exam_date}`
      ).join('\n');
      
      return {
        content: [
          {
            type: 'text' as const,
            text: `Results for ${student.name} (${student.email}):\n\n${resultsList}\n\nAverage Score: ${average.toFixed(2)}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error getting student results: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
