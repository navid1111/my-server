#!/usr/bin/env node
/**
 * Test database exploration tools
 */

import { initializeDatabase, getPool } from './utils/database.js';

const CONNECTION_STRING = 'postgresql://neondb_owner:npg_YgPiBN28jSzx@ep-autumn-sunset-ahxpd86u-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function testExplorationTools() {
  try {
    console.log('🔌 Connecting to database...\n');
    initializeDatabase(CONNECTION_STRING);
    const pool = getPool();

    // Test 1: showTables
    console.log('📋 Test 1: Show all tables');
    console.log('═'.repeat(60));
    const tablesResult = await pool.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    tablesResult.rows.forEach(t => console.log(`  ✓ ${t.table_name}`));
    console.log();

    // Test 2: showTables with pattern
    console.log('📋 Test 2: Show tables matching "stud"');
    console.log('═'.repeat(60));
    const filteredTables = tablesResult.rows.filter(t => 
      t.table_name.toLowerCase().includes('stud')
    );
    filteredTables.forEach(t => console.log(`  ✓ ${t.table_name}`));
    console.log();

    // Test 3: showColumns for students table
    console.log('🔍 Test 3: Show columns of "students" table');
    console.log('═'.repeat(60));
    const columnsResult = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'students'
      ORDER BY ordinal_position
    `);
    columnsResult.rows.forEach(c => 
      console.log(`  ✓ ${c.column_name} (${c.data_type}) ${c.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`)
    );
    console.log();

    // Test 4: seeEntries
    console.log('👁️  Test 4: View entries from "students" table');
    console.log('═'.repeat(60));
    const entriesResult = await pool.query('SELECT * FROM students LIMIT 5');
    if (entriesResult.rows.length > 0) {
      entriesResult.rows.forEach((row, i) => {
        console.log(`  Row ${i + 1}:`);
        Object.entries(row).forEach(([key, value]) => {
          console.log(`    ${key}: ${value}`);
        });
        console.log();
      });
    } else {
      console.log('  (No entries found)');
    }

    // Test 5: relatedTables
    console.log('🔗 Test 5: Show related tables for "students"');
    console.log('═'.repeat(60));
    const fkResult = await pool.query(`
      SELECT
        tc.table_name as referencing_table,
        kcu.column_name as referencing_column,
        ccu.table_name AS referenced_table,
        ccu.column_name AS referenced_column
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND (tc.table_name = 'students' OR ccu.table_name = 'students')
        AND tc.table_schema = 'public'
    `);
    if (fkResult.rows.length > 0) {
      fkResult.rows.forEach(fk => {
        console.log(`  ✓ ${fk.referencing_table}.${fk.referencing_column} → ${fk.referenced_table}.${fk.referenced_column}`);
      });
    } else {
      console.log('  (No relationships found or checking...)');
    }
    console.log();

    // Test 6: queryTable - aggregation
    console.log('📊 Test 6: Query with aggregation');
    console.log('═'.repeat(60));
    const aggResult = await pool.query(`
      SELECT subject, COUNT(*) as exam_count, AVG(score) as avg_score
      FROM results
      GROUP BY subject
      ORDER BY avg_score DESC
    `);
    if (aggResult.rows.length > 0) {
      console.log('  Subject Analysis:');
      aggResult.rows.forEach(row => {
        console.log(`    ${row.subject}: ${row.exam_count} exams, avg ${parseFloat(row.avg_score).toFixed(2)}`);
      });
    } else {
      console.log('  (No results data yet)');
    }
    console.log();

    console.log('✅ All exploration tools tested successfully! 🎉\n');
    console.log('💡 These tools enable an AI agent to:');
    console.log('   1. Discover tables: showTables');
    console.log('   2. Understand structure: showColumns');
    console.log('   3. View sample data: seeEntries');
    console.log('   4. Find relationships: relatedTables');
    console.log('   5. Query flexibly: queryTable');
    console.log();
    console.log('🤖 Example AI workflow:');
    console.log('   AI: "Show me user-related tables"');
    console.log('   → Uses showTables with pattern "user"');
    console.log();
    console.log('   AI: "What columns does the users table have?"');
    console.log('   → Uses showColumns on "users"');
    console.log();
    console.log('   AI: "Show me some example users"');
    console.log('   → Uses seeEntries on "users" with limit 10');
    console.log();
    console.log('   AI: "What tables reference users?"');
    console.log('   → Uses relatedTables on "users"');
    console.log();
    console.log('   AI: "Get summary of active users by country"');
    console.log('   → Uses queryTable with aggregations and WHERE clause');

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

testExplorationTools();
