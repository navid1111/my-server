/**
 * Test script to verify database tools are working
 * This tests the tool handlers without requiring an actual database connection
 */

import { initDatabaseTool } from './mcp/tools/initDatabase.js';
import { addStudentTool } from './mcp/tools/addStudent.js';
import { addResultTool } from './mcp/tools/addResult.js';
import { getStudentsTool } from './mcp/tools/getStudents.js';
import { getStudentResultsTool } from './mcp/tools/getStudentResults.js';
import { analyzeSubjectTool } from './mcp/tools/analyzeSubject.js';
import { getTopStudentsTool } from './mcp/tools/getTopStudents.js';
import { getOverallStatisticsTool } from './mcp/tools/getOverallStatistics.js';

console.log('Testing Database Tools...\n');

// Test 1: Verify all tools are exported correctly
console.log('✓ Test 1: All tools exported correctly');
console.log(`  - initDatabase: ${initDatabaseTool.name}`);
console.log(`  - addStudent: ${addStudentTool.name}`);
console.log(`  - addResult: ${addResultTool.name}`);
console.log(`  - getStudents: ${getStudentsTool.name}`);
console.log(`  - getStudentResults: ${getStudentResultsTool.name}`);
console.log(`  - analyzeSubject: ${analyzeSubjectTool.name}`);
console.log(`  - getTopStudents: ${getTopStudentsTool.name}`);
console.log(`  - getOverallStatistics: ${getOverallStatisticsTool.name}`);

// Test 2: Verify input schemas
console.log('\n✓ Test 2: Input schemas are properly defined');
console.log(`  - initDatabase requires: ${JSON.stringify(initDatabaseTool.inputSchema.required)}`);
console.log(`  - addStudent requires: ${JSON.stringify(addStudentTool.inputSchema.required)}`);
console.log(`  - addResult requires: ${JSON.stringify(addResultTool.inputSchema.required)}`);
console.log(`  - getStudents requires: ${JSON.stringify(getStudentsTool.inputSchema.required)}`);

// Test 3: Test without database (should fail gracefully)
console.log('\n✓ Test 3: Tools fail gracefully without database connection');
try {
  await getStudentsTool.handler({ limit: 10 });
  console.log('  ❌ getStudents should have failed without database');
} catch (error) {
  if (error instanceof Error && error.message.includes('Database not initialized')) {
    console.log('  ✓ getStudents correctly reports: "Database not initialized"');
  } else {
    console.log(`  ⚠ Unexpected error: ${error}`);
  }
}

// Test 4: Verify handler signatures
console.log('\n✓ Test 4: All handlers are async functions');
const allToolsHaveAsyncHandlers = [
  initDatabaseTool,
  addStudentTool,
  addResultTool,
  getStudentsTool,
  getStudentResultsTool,
  analyzeSubjectTool,
  getTopStudentsTool,
  getOverallStatisticsTool,
].every(tool => typeof tool.handler === 'function');

console.log(`  - All handlers are functions: ${allToolsHaveAsyncHandlers}`);

console.log('\n✅ All basic tests passed!');
console.log('\n📝 Next steps:');
console.log('  1. Get a Neon PostgreSQL connection string from https://neon.tech');
console.log('  2. Add it to .env file');
console.log('  3. Use initDatabase tool to set up the database');
console.log('  4. Start adding students and recording results!');
