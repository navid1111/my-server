import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const addResultTool = {
  name: 'addResult',
  description: 'Add an exam result for a student',
  inputSchema: {
    type: 'object',
    properties: {
      studentId: {
        type: 'number',
        description: 'Student ID',
      },
      subject: {
        type: 'string',
        description: 'Subject name (e.g., Math, Science, English)',
      },
      score: {
        type: 'number',
        description: 'Score (0-100)',
      },
      examDate: {
        type: 'string',
        description: 'Exam date (YYYY-MM-DD format)',
      },
      examType: {
        type: 'string',
        description: 'Exam type (e.g., Midterm, Final, Quiz)',
      },
    },
    required: ['studentId', 'subject', 'score', 'examDate'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      studentId: z.number(),
      subject: z.string(),
      score: z.number().min(0).max(100),
      examDate: z.string(),
      examType: z.string().optional(),
    });
    const parsed = schema.parse(args);
    try {
      const pool = getPool();
      
      // Verify student exists
      const studentCheck = await pool.query('SELECT id, name FROM students WHERE id = $1', [parsed.studentId]);
      if (studentCheck.rows.length === 0) {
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
      
      const result = await pool.query(
        'INSERT INTO results (student_id, subject, score, exam_date, exam_type) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [parsed.studentId, parsed.subject, parsed.score, parsed.examDate, parsed.examType || null]
      );
      
      const examResult = result.rows[0];
      const studentName = studentCheck.rows[0].name;
      
      return {
        content: [
          {
            type: 'text' as const,
            text: `Result added successfully!\nStudent: ${studentName}\nSubject: ${examResult.subject}\nScore: ${examResult.score}\nExam Date: ${examResult.exam_date}\nExam Type: ${examResult.exam_type || 'Not specified'}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error adding result: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
