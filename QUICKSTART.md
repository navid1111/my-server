# Quick Start Guide - Student Database

## Step 1: Get Your Neon Database

1. Go to [https://neon.tech](https://neon.tech)
2. Sign up for a free account
3. Create a new project
4. Copy your connection string (it looks like):
   ```
   postgresql://username:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
   ```

## Step 2: Configure Your Server

1. In the Claude Desktop config, add your connection string to the server args:
   
   Open: `%APPDATA%\Claude\claude_desktop_config.json`
   
   ```json
   {
     "mcpServers": {
       "my-server": {
         "command": "node",
         "args": [
           "E:/reddot/laravel/code/mcp-server2/my-server/dist/stdio-server.js"
         ],
         "env": {
           "NEON_CONNECTION_STRING": "your-connection-string-here"
         }
       }
     }
   }
   ```

## Step 3: Test Your Setup

In Claude, try these commands in order:

### Initialize Database
```
Use the initDatabase tool with my connection string to set up the tables.
```

### Add Students
```
Add a student named "Alice Johnson" with email alice@example.com in Grade 10
Add a student named "Bob Smith" with email bob@example.com in Grade 11
Add a student named "Carol White" with email carol@example.com in Grade 10
```

### Add Results
```
Add these results:
- Alice Johnson: Math 95, Science 88, English 92
- Bob Smith: Math 78, Science 85, English 90
- Carol White: Math 92, Science 94, English 87
Use today's date and mark them as "Midterm" exams
```

### View Statistics
```
Show me:
1. Overall statistics for all students
2. Top 3 students
3. Analysis of Math results
4. All results for Alice Johnson
```

## Step 4: Verify Everything Works

You should see:
- ✅ Database initialized with students and results tables
- ✅ 3 students added successfully
- ✅ 9 exam results recorded
- ✅ Statistics showing averages, grades, and rankings
- ✅ Subject analysis with passing rates

## Troubleshooting

### Error: "Database not initialized"
- Make sure you called initDatabase first with your connection string
- Check that your connection string is correct

### Error: "relation does not exist"
- The tables weren't created - try initDatabase again
- Check your Neon dashboard to verify the database exists

### Error: "Student with ID X not found"
- Use getStudents to see all student IDs
- Make sure you're using the correct student ID when adding results

### Connection errors
- Verify your Neon database is active (not paused)
- Check your connection string includes `?sslmode=require`
- Make sure your IP is not blocked (Neon free tier allows all IPs)

## Example Session

```
You: Initialize the database with my Neon connection string: postgresql://...

Claude: ✓ Database initialized successfully. Tables created: students, results

You: Add student Alice Johnson, alice@test.com, Grade 10

Claude: ✓ Student added! ID: 1, Name: Alice Johnson

You: Add math result for student ID 1, score 95, date 2024-11-15, midterm

Claude: ✓ Result added! Alice Johnson - Math: 95 (Midterm)

You: Show me overall statistics

Claude: 
Overall Statistics:
Total Students: 1
Total Exam Results: 1
Average Score: 95.00
Grade Distribution:
- Excellent (90-100): 1
...
```

## Next Steps

Once your database is working:
1. Add more students and results
2. Try different analysis queries
3. Track student progress over time
4. Compare subject performances
5. Identify students who need help

Enjoy your student management system! 🎓
