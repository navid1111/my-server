import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const getTopStudentsTool = {
  name: 'getTopStudents',
  description: 'Get the top performing students based on average scores, optionally filtered by subject',
  inputSchema: {
    type: 'object',
    properties: {
      limit: {
        type: 'number',
        description: 'Number of top students to return (default: 10)',
      },
      subject: {
        type: 'string',
        description: 'Filter by specific subject (optional)',
      },
    },
    required: [],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      limit: z.number().optional(),
      subject: z.string().optional(),
    });
    const parsed = schema.parse(args);
    try {
      const pool = getPool();
      const limit = parsed.limit || 10;
      
      let query;
      let params;
      
      if (parsed.subject) {
        query = `
          SELECT 
            s.id,
            s.name,
            s.email,
            AVG(r.score) as average_score,
            COUNT(r.id) as exam_count
          FROM students s
          JOIN results r ON s.id = r.student_id
          WHERE r.subject = $1
          GROUP BY s.id, s.name, s.email
          HAVING COUNT(r.id) > 0
          ORDER BY average_score DESC
          LIMIT $2
        `;
        params = [parsed.subject, limit];
      } else {
        query = `
          SELECT 
            s.id,
            s.name,
            s.email,
            AVG(r.score) as average_score,
            COUNT(r.id) as exam_count
          FROM students s
          JOIN results r ON s.id = r.student_id
          GROUP BY s.id, s.name, s.email
          HAVING COUNT(r.id) > 0
          ORDER BY average_score DESC
          LIMIT $1
        `;
        params = [limit];
      }
      
      const result = await pool.query(query, params);
      
      if (result.rows.length === 0) {
        return {
          content: [
            {
              type: 'text' as const,
              text: parsed.subject 
                ? `No results found for subject: ${parsed.subject}`
                : 'No student results found',
            },
          ],
        };
      }
      
      const topList = result.rows.map((student, index) => 
        `${index + 1}. ${student.name} (ID: ${student.id})
   Average Score: ${parseFloat(student.average_score).toFixed(2)}
   Total Exams: ${student.exam_count}`
      ).join('\n\n');
      
      const title = parsed.subject 
        ? `Top ${result.rows.length} Students in ${parsed.subject}:`
        : `Top ${result.rows.length} Students Overall:`;
      
      return {
        content: [
          {
            type: 'text' as const,
            text: `${title}\n\n${topList}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error getting top students: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
