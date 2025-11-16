#!/usr/bin/env node
/**
 * Test the database tools with your Neon connection
 */

import { initializeDatabase, setupTables, getPool } from './utils/database.js';

const CONNECTION_STRING = 'postgresql://neondb_owner:npg_YgPiBN28jSzx@ep-autumn-sunset-ahxpd86u-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function testDatabase() {
  try {
    console.log('🔌 Connecting to Neon database...');
    initializeDatabase(CONNECTION_STRING);
    
    console.log('📊 Setting up tables...');
    await setupTables();
    console.log('✅ Database initialized successfully!\n');

    const pool = getPool();

    // Add a test student
    console.log('👤 Adding test student...');
    const studentResult = await pool.query(
      'INSERT INTO students (name, email, grade_level) VALUES ($1, $2, $3) RETURNING *',
      ['Alice Johnson', 'alice' + Date.now() + '@example.com', 'Grade 10']
    );
    const student = studentResult.rows[0];
    console.log(`✅ Student added: ${student.name} (ID: ${student.id})\n`);

    // Add test results
    console.log('📝 Adding test results...');
    const today = new Date().toISOString().split('T')[0];
    
    await pool.query(
      'INSERT INTO results (student_id, subject, score, exam_date, exam_type) VALUES ($1, $2, $3, $4, $5)',
      [student.id, 'Mathematics', 95, today, 'Midterm']
    );
    console.log('  ✅ Math: 95');

    await pool.query(
      'INSERT INTO results (student_id, subject, score, exam_date, exam_type) VALUES ($1, $2, $3, $4, $5)',
      [student.id, 'Science', 88, today, 'Midterm']
    );
    console.log('  ✅ Science: 88');

    await pool.query(
      'INSERT INTO results (student_id, subject, score, exam_date, exam_type) VALUES ($1, $2, $3, $4, $5)',
      [student.id, 'English', 92, today, 'Midterm']
    );
    console.log('  ✅ English: 92\n');

    // Get statistics
    console.log('📊 Getting statistics...');
    const stats = await pool.query(`
      SELECT 
        AVG(score) as average,
        MAX(score) as highest,
        MIN(score) as lowest
      FROM results
      WHERE student_id = $1
    `, [student.id]);

    const avg = parseFloat(stats.rows[0].average).toFixed(2);
    console.log(`  Average Score: ${avg}`);
    console.log(`  Highest Score: ${stats.rows[0].highest}`);
    console.log(`  Lowest Score: ${stats.rows[0].lowest}\n`);

    // Get all students count
    const countResult = await pool.query('SELECT COUNT(*) as total FROM students');
    const totalStudents = countResult.rows[0].total;
    console.log(`📈 Total students in database: ${totalStudents}`);

    const resultsCount = await pool.query('SELECT COUNT(*) as total FROM results');
    const totalResults = resultsCount.rows[0].total;
    console.log(`📈 Total exam results in database: ${totalResults}\n`);

    console.log('✅ All tests passed! Database is working perfectly! 🎉\n');
    console.log('💡 You can now use these tools in Claude Desktop:');
    console.log('   - initDatabase (call this first with your connection string)');
    console.log('   - addStudent');
    console.log('   - addResult');
    console.log('   - getStudents');
    console.log('   - getStudentResults');
    console.log('   - analyzeSubject');
    console.log('   - getTopStudents');
    console.log('   - getOverallStatistics');

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

testDatabase();
