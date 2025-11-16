import { z } from 'zod';
import { getPool } from '../../utils/database.js';

export const analyzeSubjectTool = {
  name: 'analyzeSubject',
  description: 'Analyze results for a specific subject across all students (average, highest, lowest, passing rate)',
  inputSchema: {
    type: 'object',
    properties: {
      subject: {
        type: 'string',
        description: 'Subject name to analyze',
      },
    },
    required: ['subject'],
  },
  handler: async (args: unknown) => {
    const schema = z.object({
      subject: z.string(),
    });
    const parsed = schema.parse(args);
    try {
      const pool = getPool();
      
      const result = await pool.query(
        `SELECT 
          COUNT(*) as total_exams,
          AVG(score) as average_score,
          MAX(score) as highest_score,
          MIN(score) as lowest_score,
          COUNT(CASE WHEN score >= 60 THEN 1 END) as passing_count,
          COUNT(CASE WHEN score >= 90 THEN 1 END) as excellent_count
         FROM results 
         WHERE subject = $1`,
        [parsed.subject]
      );
      
      if (result.rows[0].total_exams === '0') {
        return {
          content: [
            {
              type: 'text' as const,
              text: `No results found for subject: ${parsed.subject}`,
            },
          ],
        };
      }
      
      const stats = result.rows[0];
      const passingRate = (parseInt(stats.passing_count) / parseInt(stats.total_exams)) * 100;
      const excellenceRate = (parseInt(stats.excellent_count) / parseInt(stats.total_exams)) * 100;
      
      // Get top performers
      const topPerformers = await pool.query(
        `SELECT s.name, r.score, r.exam_date
         FROM results r
         JOIN students s ON r.student_id = s.id
         WHERE r.subject = $1
         ORDER BY r.score DESC
         LIMIT 5`,
        [parsed.subject]
      );
      
      const topList = topPerformers.rows.map(p => 
        `${p.name}: ${p.score}`
      ).join('\n');
      
      return {
        content: [
          {
            type: 'text' as const,
            text: `Analysis for ${parsed.subject}:

Total Exams: ${stats.total_exams}
Average Score: ${parseFloat(stats.average_score).toFixed(2)}
Highest Score: ${stats.highest_score}
Lowest Score: ${stats.lowest_score}
Passing Rate (≥60): ${passingRate.toFixed(1)}%
Excellence Rate (≥90): ${excellenceRate.toFixed(1)}%

Top 5 Performers:
${topList}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error analyzing subject: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
