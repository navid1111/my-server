import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const addStudentTool = {
  name: 'addStudent',
  description: 'Add a new student to the database',
  inputSchema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: 'Student name',
      },
      email: {
        type: 'string',
        description: 'Student email',
      },
      gradeLevel: {
        type: 'string',
        description: 'Grade level (e.g., "Grade 10", "Year 1")',
      },
    },
    required: ['name', 'email'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      name: z.string(),
      email: z.string().email(),
      gradeLevel: z.string().optional(),
    });
    const parsed = schema.parse(args);
    try {
      const pool = getPool();
      const result = await pool.query(
        'INSERT INTO students (name, email, grade_level) VALUES ($1, $2, $3) RETURNING *',
        [parsed.name, parsed.email, parsed.gradeLevel || null]
      );
      
      const student = result.rows[0];
      
      return {
        content: [
          {
            type: 'text' as const,
            text: `Student added successfully!\nID: ${student.id}\nName: ${student.name}\nEmail: ${student.email}\nGrade Level: ${student.grade_level || 'Not specified'}\nEnrollment Date: ${student.enrollment_date}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error adding student: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
