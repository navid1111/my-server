#!/usr/bin/env node
/**
 * Demo: AI Agent exploring database like an intern
 */

import { initializeDatabase, setupTables, getPool } from './utils/database.js';
import { showTablesTool } from './mcp/tools/showTables.js';
import { showColumnsTool } from './mcp/tools/showColumns.js';
import { seeEntriesTool } from './mcp/tools/seeEntries.js';
import { relatedTablesTool } from './mcp/tools/relatedTables.js';
import { queryTableTool } from './mcp/tools/queryTable.js';

const CONNECTION_STRING = 'postgresql://neondb_owner:npg_YgPiBN28jSzx@ep-autumn-sunset-ahxpd86u-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function aiInternDemo() {
  console.log('🤖 AI Database Intern Demo\n');
  console.log('═'.repeat(70));
  console.log('Scenario: AI is asked to "Give me a summary of student data"');
  console.log('═'.repeat(70));
  console.log();

  // Initialize
  initializeDatabase(CONNECTION_STRING);
  await setupTables();

  console.log('💭 AI thinks: "I need to find tables related to students..."\n');
  
  // Step 1: Find student tables
  console.log('🔍 Step 1: AI calls showTables with pattern "stud"');
  console.log('-'.repeat(70));
  const tablesResult = await showTablesTool.handler({ pattern: 'stud' });
  console.log((tablesResult as any).content[0].text);
  console.log();

  console.log('💭 AI thinks: "Found \'students\' table! Let me check its structure..."\n');

  // Step 2: Examine students table structure
  console.log('🔍 Step 2: AI calls showColumns on "students"');
  console.log('-'.repeat(70));
  const columnsResult = await showColumnsTool.handler({ tableName: 'students' });
  console.log((columnsResult as any).content[0].text);
  console.log();

  console.log('💭 AI thinks: "Good! I see id, name, email, grade_level. Let me see some actual data..."\n');

  // Step 3: View sample data
  console.log('🔍 Step 3: AI calls seeEntries to view sample students');
  console.log('-'.repeat(70));
  const entriesResult = await seeEntriesTool.handler({ 
    tableName: 'students', 
    limit: 3 
  });
  console.log((entriesResult as any).content[0].text);
  console.log();

  console.log('💭 AI thinks: "I see students, but I should check if there are related tables with more info..."\n');

  // Step 4: Find related tables
  console.log('🔍 Step 4: AI calls relatedTables on "students"');
  console.log('-'.repeat(70));
  const relatedResult = await relatedTablesTool.handler({ tableName: 'students' });
  console.log((relatedResult as any).content[0].text);
  console.log();

  console.log('💭 AI thinks: "Ah! The \'results\' table has student exam data. Let me check that..."\n');

  // Step 5: Examine results table
  console.log('🔍 Step 5: AI calls seeEntries on "results" to see exam data');
  console.log('-'.repeat(70));
  const resultsEntries = await seeEntriesTool.handler({ 
    tableName: 'results', 
    limit: 5,
    orderBy: 'exam_date',
    orderDirection: 'desc'
  });
  console.log((resultsEntries as any).content[0].text);
  console.log();

  console.log('💭 AI thinks: "Great! Now let me analyze the performance data..."\n');

  // Step 6: Aggregate analysis
  console.log('🔍 Step 6: AI calls queryTable to get subject-wise statistics');
  console.log('-'.repeat(70));
  const statsResult = await queryTableTool.handler({
    tableName: 'results',
    columns: ['subject', 'COUNT(*) as exam_count', 'AVG(score) as avg_score', 'MAX(score) as highest', 'MIN(score) as lowest'],
    groupBy: ['subject'],
    orderBy: 'avg_score',
    orderDirection: 'desc'
  });
  console.log((statsResult as any).content[0].text);
  console.log();

  console.log('💭 AI thinks: "Perfect! Now I have all the information. Let me compile the summary..."\n');

  // Final AI Response
  console.log('═'.repeat(70));
  console.log('🤖 AI FINAL RESPONSE TO USER:');
  console.log('═'.repeat(70));
  console.log();
  
  const pool = getPool();
  const studentCount = await pool.query('SELECT COUNT(*) as count FROM students');
  const totalExams = await pool.query('SELECT COUNT(*) as count FROM results');
  const overallAvg = await pool.query('SELECT AVG(score) as avg FROM results');
  const topStudent = await pool.query(`
    SELECT s.name, AVG(r.score) as avg_score, COUNT(r.id) as exam_count
    FROM students s
    JOIN results r ON s.id = r.student_id
    GROUP BY s.id, s.name
    ORDER BY avg_score DESC
    LIMIT 1
  `);

  console.log('**Student Data Summary**\n');
  console.log(`📊 Database Overview:`);
  console.log(`   • Total Students: ${studentCount.rows[0].count}`);
  console.log(`   • Total Exam Results: ${totalExams.rows[0].count}`);
  console.log(`   • Overall Average Score: ${parseFloat(overallAvg.rows[0].avg).toFixed(2)}\n`);
  
  console.log(`🎓 Student Demographics:`);
  const gradeDistribution = await pool.query(`
    SELECT grade_level, COUNT(*) as count
    FROM students
    WHERE grade_level IS NOT NULL
    GROUP BY grade_level
    ORDER BY grade_level
  `);
  gradeDistribution.rows.forEach(row => {
    console.log(`   • ${row.grade_level}: ${row.count} student(s)`);
  });
  
  console.log(`\n📚 Subject Performance:`);
  const subjectStats = await pool.query(`
    SELECT subject, COUNT(*) as exams, AVG(score) as avg_score
    FROM results
    GROUP BY subject
    ORDER BY avg_score DESC
  `);
  subjectStats.rows.forEach(row => {
    console.log(`   • ${row.subject}: ${parseFloat(row.avg_score).toFixed(1)} avg (${row.exams} exams)`);
  });
  
  if (topStudent.rows.length > 0) {
    console.log(`\n🏆 Top Performer:`);
    console.log(`   • ${topStudent.rows[0].name}: ${parseFloat(topStudent.rows[0].avg_score).toFixed(1)} average across ${topStudent.rows[0].exam_count} exams`);
  }
  
  console.log('\n💡 Insights:');
  if (parseFloat(overallAvg.rows[0].avg) > 85) {
    console.log('   • Overall performance is strong (above 85%)');
  }
  console.log('   • Students are actively participating in assessments');
  console.log('   • Data spans multiple subjects and grade levels');
  
  console.log();
  console.log('═'.repeat(70));
  console.log('✅ Demo Complete!');
  console.log('═'.repeat(70));
  console.log();
  console.log('This demonstrates how an AI can:');
  console.log('  1. ✅ Discover relevant tables (showTables)');
  console.log('  2. ✅ Understand table structure (showColumns)');
  console.log('  3. ✅ Sample actual data (seeEntries)');
  console.log('  4. ✅ Find relationships (relatedTables)');
  console.log('  5. ✅ Perform analysis (queryTable)');
  console.log('  6. ✅ Synthesize comprehensive insights');
  console.log();
  console.log('All without prior knowledge of the database schema! 🎉');

  await pool.end();
  process.exit(0);
}

aiInternDemo().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
