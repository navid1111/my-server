# Database Exploration Tools

These tools enable AI agents to intelligently explore and analyze database tables without prior knowledge of the schema. Perfect for scenarios where an AI "intern" needs to discover and summarize data from complex databases.

## Use Case: The AI Database Intern

Imagine asking an AI agent: *"Give me a summary of the user table from the database"*

The AI doesn't know:
- If the table is called "user", "users", "user_profiles", or something else
- What columns exist in the table
- How the table relates to other tables
- What kind of data it contains

**With these tools, the AI can:**
1. **Discover** tables by searching for patterns
2. **Examine** table structure and column types
3. **View** sample data to understand content
4. **Understand** relationships with other tables
5. **Query** and aggregate data intelligently

## Available Tools

### 1. showTables
**Purpose:** Discover what tables exist in the database

**Parameters:**
- `pattern` (optional): Filter tables by name (e.g., "user" matches "users", "user_profiles")

**Example Use:**
```json
{
  "pattern": "user"
}
```

**AI Workflow:**
```
User: "Tell me about user data"
AI thinks: "I need to find user-related tables first"
AI calls: showTables with pattern "user"
AI receives: ["users", "user_profiles", "user_sessions"]
AI decides: "Let me examine the 'users' table"
```

---

### 2. showColumns
**Purpose:** Understand the structure of a table

**Parameters:**
- `tableName` (required): Name of the table to inspect

**Returns:**
- Column names and data types
- Nullable constraints
- Primary keys
- Foreign keys with references
- Default values
- Total row count

**Example Use:**
```json
{
  "tableName": "students"
}
```

**AI Workflow:**
```
AI calls: showColumns on "students"
AI sees: 
  - id (integer, PRIMARY KEY)
  - name (varchar, NOT NULL)
  - email (varchar, UNIQUE, NOT NULL)
  - grade_level (varchar, NULL)
  - enrollment_date (timestamp, default NOW())
AI understands: "This stores student information with unique emails"
```

---

### 3. seeEntries
**Purpose:** View actual data from a table

**Parameters:**
- `tableName` (required): Table to query
- `limit` (optional): Number of rows (default: 10, max: 100)
- `offset` (optional): Skip rows (for pagination)
- `columns` (optional): Specific columns to show
- `orderBy` (optional): Column to sort by
- `orderDirection` (optional): "asc" or "desc"

**Example Use:**
```json
{
  "tableName": "students",
  "limit": 5,
  "columns": ["id", "name", "email"],
  "orderBy": "enrollment_date",
  "orderDirection": "desc"
}
```

**AI Workflow:**
```
AI calls: seeEntries on "students" with limit 3
AI sees sample data:
  Row 1: id=1, name="Alice Johnson", email="alice@example.com", grade="10"
  Row 2: id=2, name="Bob Smith", email="bob@example.com", grade="11"
  Row 3: id=3, name="Carol White", email="carol@example.com", grade="10"
AI understands: "This contains student enrollment data"
```

---

### 4. relatedTables
**Purpose:** Discover table relationships through foreign keys

**Parameters:**
- `tableName` (required): Table to find relationships for

**Returns:**
- Tables that this table references (outgoing FKs)
- Tables that reference this table (incoming FKs)
- Relationship details (columns and references)
- Row counts for related tables

**Example Use:**
```json
{
  "tableName": "students"
}
```

**AI Workflow:**
```
AI calls: relatedTables on "students"
AI discovers:
  📥 Tables that reference students:
    ← results (results.student_id → students.id)
    ← attendance (attendance.student_id → students.id)
  
AI understands: "Students have exam results and attendance records"
AI decides: "To fully summarize student data, I should also check the 'results' table"
```

---

### 5. queryTable
**Purpose:** Execute custom queries with conditions and aggregations

**Parameters:**
- `tableName` (required): Table to query
- `columns` (required): Array of columns or aggregations (e.g., ["*"], ["name", "COUNT(*)"], ["AVG(score)"])
- `where` (optional): WHERE clause condition
- `groupBy` (optional): Array of columns to group by
- `orderBy` (optional): Column to sort by
- `orderDirection` (optional): "asc" or "desc"
- `limit` (optional): Max rows (default: 50, max: 1000)

**Example Use:**
```json
{
  "tableName": "results",
  "columns": ["subject", "COUNT(*) as exam_count", "AVG(score) as avg_score"],
  "groupBy": ["subject"],
  "orderBy": "avg_score",
  "orderDirection": "desc",
  "limit": 10
}
```

**AI Workflow:**
```
User: "What's the average score by subject?"
AI calls: queryTable with aggregation
AI receives:
  Mathematics: 5 exams, avg 92.5
  Science: 4 exams, avg 88.3
  English: 3 exams, avg 85.7
AI responds: "Students perform best in Mathematics (avg 92.5)"
```

---

## Complete AI Workflow Example

**User Request:** "Give me a summary of student performance"

### Step 1: Discover Tables
```javascript
AI: showTables({ pattern: "stud" })
Result: ["students", "study_groups"]

AI: showTables({ pattern: "exam" })
Result: ["results"] // Ah, results might contain exam data
```

### Step 2: Examine Structure
```javascript
AI: showColumns({ tableName: "students" })
Result: id, name, email, grade_level, enrollment_date

AI: showColumns({ tableName: "results" })
Result: id, student_id (FK→students), subject, score, exam_date, exam_type
```

### Step 3: Understand Relationships
```javascript
AI: relatedTables({ tableName: "students" })
Result: 
  - results table references students
  - students has 5 students
  - results has 15 exam records
```

### Step 4: Sample Data
```javascript
AI: seeEntries({ tableName: "students", limit: 3 })
Result: Alice (Grade 10), Bob (Grade 11), Carol (Grade 10)

AI: seeEntries({ tableName: "results", limit: 5, orderBy: "exam_date" })
Result: Recent exams in Math, Science, English with scores
```

### Step 5: Analytical Queries
```javascript
AI: queryTable({
  tableName: "results",
  columns: ["COUNT(DISTINCT student_id) as student_count", "AVG(score) as overall_avg"],
})
Result: 5 students, 88.5 average score

AI: queryTable({
  tableName: "results",
  columns: ["subject", "AVG(score) as avg_score", "COUNT(*) as exams"],
  groupBy: ["subject"],
  orderBy: "avg_score",
  orderDirection: "desc"
})
Result: Math leads with 92.5 avg, followed by Science 88.3
```

### Step 6: AI Summary Response
```
Based on the database analysis:

**Student Performance Summary**

Total Students: 5 (across grades 9-12)
Total Exams Taken: 15
Overall Average Score: 88.5

**Performance by Subject:**
1. Mathematics: 92.5 average (5 exams)
2. Science: 88.3 average (4 exams)
3. English: 85.7 average (3 exams)

**Key Insights:**
- Students perform strongest in Mathematics
- All students are actively participating in exams
- Overall performance is solid (B+ average)

**Notable Students:**
- Alice Johnson (Grade 10): 95 in Math (top performer)
- Enrolled: 5 students currently active
```

---

## Tool Combination Strategies

### Strategy 1: Schema Discovery
```
1. showTables() → Get all tables
2. For each interesting table:
   - showColumns(tableName) → Understand structure
   - relatedTables(tableName) → Map relationships
3. Build mental model of database
```

### Strategy 2: Data Analysis
```
1. showTables({ pattern: keyword }) → Find relevant tables
2. seeEntries(tableName, { limit: 10 }) → Sample data
3. queryTable(tableName, { aggregations }) → Get insights
4. Synthesize findings into report
```

### Strategy 3: Deep Dive
```
1. showColumns(mainTable) → Understand main entity
2. relatedTables(mainTable) → Find connected data
3. For each related table:
   - seeEntries() → Sample related data
   - queryTable() → Join and aggregate
4. Create comprehensive analysis
```

---

## Security & Best Practices

### Automatic Protections
- ✅ SQL injection prevention (parameterized queries)
- ✅ Table existence validation
- ✅ Column name verification
- ✅ Row limits enforced (max 1000)
- ✅ Read-only operations only (SELECT)

### Recommended Usage
1. **Always start with showTables** to discover what exists
2. **Use showColumns** before querying unfamiliar tables
3. **Sample with seeEntries** before large aggregations
4. **Check relatedTables** for complete context
5. **Use queryTable** for specific insights

### Error Handling
All tools return helpful errors:
- "Table does not exist" → Use showTables first
- "Column not found" → Use showColumns to see available columns
- "Invalid query syntax" → Check SQL syntax in WHERE/ORDER BY clauses

---

## Real-World Examples

### Example 1: User Analysis
```
User: "How many active users do we have?"

AI workflow:
1. showTables({ pattern: "user" }) → finds "users"
2. showColumns({ tableName: "users" }) → sees "status" column
3. queryTable({ 
     tableName: "users",
     columns: ["COUNT(*)"],
     where: "status = 'active'"
   })
Answer: "You have 1,243 active users"
```

### Example 2: Sales Report
```
User: "What are our top-selling products this month?"

AI workflow:
1. showTables({ pattern: "order" }) → finds "orders", "order_items"
2. relatedTables({ tableName: "orders" }) → sees connection to products
3. queryTable({
     tableName: "order_items",
     columns: ["product_id", "COUNT(*) as sales", "SUM(quantity) as units"],
     where: "order_date >= '2024-11-01'",
     groupBy: ["product_id"],
     orderBy: "sales",
     orderDirection: "desc",
     limit: 10
   })
Answer: "Top 10 products with sales figures..."
```

### Example 3: Data Quality Check
```
User: "Are there any students without exam results?"

AI workflow:
1. showTables() → confirms "students" and "results" exist
2. queryTable({
     tableName: "students",
     columns: ["id", "name"],
     where: "id NOT IN (SELECT DISTINCT student_id FROM results)"
   })
Answer: "Yes, 2 students have no exam results: [names]"
```

---

## Integration with Claude Desktop

These tools work seamlessly through the MCP protocol. Example conversation:

```
You: "What tables do we have related to inventory?"

Claude: Let me check...
[Uses showTables with pattern "inventory"]

Claude: I found 3 inventory-related tables:
- inventory_items
- inventory_transactions
- inventory_locations

Would you like me to examine any of these?

You: "Show me the inventory_items structure"

Claude: [Uses showColumns on "inventory_items"]

Claude: The inventory_items table has:
- id (primary key)
- sku (unique product code)
- name, description
- quantity_on_hand
- reorder_level
- last_updated

Currently has 1,450 items. Would you like to see some examples?
```

---

## Summary

These 5 tools transform an AI from a rigid query executor into an intelligent database analyst that can:

✅ **Discover** - Find tables without knowing exact names
✅ **Understand** - Learn structure and relationships autonomously  
✅ **Explore** - Sample data to grasp content and patterns
✅ **Analyze** - Execute complex queries and aggregations
✅ **Synthesize** - Combine findings into meaningful insights

Perfect for scenarios where the AI needs to work with unfamiliar databases or answer open-ended questions about data.
