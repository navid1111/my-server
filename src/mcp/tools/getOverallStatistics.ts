import { getPool } from '../../utils/database.js';

export const getOverallStatisticsTool = {
  name: 'getOverallStatistics',
  description: 'Get overall statistics for all students and results in the database',
  inputSchema: {
    type: 'object',
    properties: {},
    required: [],
  },
  handler: async () => {
    try {
      const pool = getPool();
      
      // Total students and results
      const totals = await pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM students) as total_students,
          (SELECT COUNT(*) FROM results) as total_results
      `);
      
      // Overall statistics
      const overallStats = await pool.query(`
        SELECT 
          AVG(score) as average_score,
          MAX(score) as highest_score,
          MIN(score) as lowest_score,
          COUNT(DISTINCT subject) as total_subjects
        FROM results
      `);
      
      // Subject breakdown
      const subjectBreakdown = await pool.query(`
        SELECT 
          subject,
          COUNT(*) as exam_count,
          AVG(score) as avg_score
        FROM results
        GROUP BY subject
        ORDER BY avg_score DESC
      `);
      
      // Performance distribution
      const distribution = await pool.query(`
        SELECT 
          COUNT(CASE WHEN score >= 90 THEN 1 END) as excellent,
          COUNT(CASE WHEN score >= 80 AND score < 90 THEN 1 END) as very_good,
          COUNT(CASE WHEN score >= 70 AND score < 80 THEN 1 END) as good,
          COUNT(CASE WHEN score >= 60 AND score < 70 THEN 1 END) as satisfactory,
          COUNT(CASE WHEN score < 60 THEN 1 END) as needs_improvement
        FROM results
      `);
      
      const stats = overallStats.rows[0];
      const dist = distribution.rows[0];
      
      const subjectList = subjectBreakdown.rows.map(s => 
        `  ${s.subject}: ${s.exam_count} exams, avg ${parseFloat(s.avg_score).toFixed(2)}`
      ).join('\n');
      
      return {
        content: [
          {
            type: 'text' as const,
            text: `Overall Statistics:

Total Students: ${totals.rows[0].total_students}
Total Exam Results: ${totals.rows[0].total_results}
Subjects: ${stats.total_subjects}

Performance Metrics:
Average Score: ${stats.average_score ? parseFloat(stats.average_score).toFixed(2) : 'N/A'}
Highest Score: ${stats.highest_score || 'N/A'}
Lowest Score: ${stats.lowest_score || 'N/A'}

Grade Distribution:
Excellent (90-100): ${dist.excellent}
Very Good (80-89): ${dist.very_good}
Good (70-79): ${dist.good}
Satisfactory (60-69): ${dist.satisfactory}
Needs Improvement (<60): ${dist.needs_improvement}

Subject Breakdown:
${subjectList || 'No subjects yet'}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Error getting statistics: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
