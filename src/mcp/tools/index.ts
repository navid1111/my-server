/**
 * Tool registry - Central export for all MCP tools
 */

import { echoTool } from './echo.js';
import { weatherappTool } from './weatherapp.js';
import { testcasegeneratorTool } from './testcasegenerator.js';
import { initDatabaseTool } from './initDatabase.js';
import { addStudentTool } from './addStudent.js';
import { addResultTool } from './addResult.js';
import { getStudentsTool } from './getStudents.js';
import { getStudentResultsTool } from './getStudentResults.js';
import { analyzeSubjectTool } from './analyzeSubject.js';
import { getTopStudentsTool } from './getTopStudents.js';
import { getOverallStatisticsTool } from './getOverallStatistics.js';
import { showTablesTool } from './showTables.js';
import { showColumnsTool } from './showColumns.js';
import { seeEntriesTool } from './seeEntries.js';
import { relatedTablesTool } from './relatedTables.js';
import { queryTableTool } from './queryTable.js';

export interface Tool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: Record<string, unknown>;
    required?: string[];
  };
  handler: (args: unknown) => Promise<unknown>;
}

export const tools: Record<string, Tool> = {
  [echoTool.name]: echoTool,
  [weatherappTool.name]: weatherappTool,
  [testcasegeneratorTool.name]: testcasegeneratorTool,
  [initDatabaseTool.name]: initDatabaseTool,
  [addStudentTool.name]: addStudentTool,
  [addResultTool.name]: addResultTool,
  [getStudentsTool.name]: getStudentsTool,
  [getStudentResultsTool.name]: getStudentResultsTool,
  [analyzeSubjectTool.name]: analyzeSubjectTool,
  [getTopStudentsTool.name]: getTopStudentsTool,
  [getOverallStatisticsTool.name]: getOverallStatisticsTool,
  [showTablesTool.name]: showTablesTool,
  [showColumnsTool.name]: showColumnsTool,
  [seeEntriesTool.name]: seeEntriesTool,
  [relatedTablesTool.name]: relatedTablesTool,
  [queryTableTool.name]: queryTableTool,
};
