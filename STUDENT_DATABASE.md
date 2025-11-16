# Student Database MCP Server

A Model Context Protocol (MCP) server with PostgreSQL database integration for managing student records and analyzing their exam results.

## Features

### Student Management
- Add students with name, email, and grade level
- View all students in the database
- Track enrollment dates automatically

### Results Management
- Record exam results for students
- Support for multiple subjects
- Track exam types (Midterm, Final, Quiz, etc.)
- Score validation (0-100 range)

### Analytics Tools
- **Subject Analysis**: View statistics for specific subjects (average, min, max, passing rate)
- **Top Performers**: Get ranked list of top students by average score
- **Student Performance**: View all results for individual students with averages
- **Overall Statistics**: Dashboard view of all database statistics

## Database Setup

### Prerequisites
1. Create a free PostgreSQL database on [Neon](https://neon.tech)
2. Copy your connection string from the Neon console

### Configuration
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your Neon connection string:
   ```
   DATABASE_URL=postgresql://username:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
   ```

## Available Tools

### 1. initDatabase
Initialize the database connection and create required tables.

**Parameters:**
- `connectionString` (string, required): Neon PostgreSQL connection string

**Example:**
```json
{
  "connectionString": "postgresql://user:pass@host/db?sslmode=require"
}
```

### 2. addStudent
Add a new student to the database.

**Parameters:**
- `name` (string, required): Student's full name
- `email` (string, required): Student's email address
- `gradeLevel` (string, optional): Grade level (e.g., "Grade 10", "Year 1")

**Example:**
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "gradeLevel": "Grade 10"
}
```

### 3. addResult
Record an exam result for a student.

**Parameters:**
- `studentId` (number, required): Student's ID
- `subject` (string, required): Subject name (e.g., "Math", "Science", "English")
- `score` (number, required): Score between 0-100
- `examDate` (string, required): Date in YYYY-MM-DD format
- `examType` (string, optional): Type of exam (e.g., "Midterm", "Final", "Quiz")

**Example:**
```json
{
  "studentId": 1,
  "subject": "Mathematics",
  "score": 85.5,
  "examDate": "2024-11-15",
  "examType": "Midterm"
}
```

### 4. getStudents
Get a list of all students.

**Parameters:**
- `limit` (number, optional): Maximum number of students to return (default: 50)

**Example:**
```json
{
  "limit": 100
}
```

### 5. getStudentResults
Get all exam results for a specific student with average score.

**Parameters:**
- `studentId` (number, required): Student's ID

**Example:**
```json
{
  "studentId": 1
}
```

### 6. analyzeSubject
Analyze performance across all students for a specific subject.

**Parameters:**
- `subject` (string, required): Subject name to analyze

**Example:**
```json
{
  "subject": "Mathematics"
}
```

**Returns:**
- Total number of exams
- Average score
- Highest and lowest scores
- Passing rate (score ≥ 60)
- Excellence rate (score ≥ 90)
- Top 5 performers

### 7. getTopStudents
Get top performing students ranked by average score.

**Parameters:**
- `limit` (number, optional): Number of students to return (default: 10)
- `subject` (string, optional): Filter by specific subject

**Example:**
```json
{
  "limit": 5,
  "subject": "Science"
}
```

### 8. getOverallStatistics
Get comprehensive statistics for the entire database.

**Parameters:** None

**Returns:**
- Total students and exam results
- Overall average score
- Grade distribution (Excellent, Very Good, Good, Satisfactory, Needs Improvement)
- Subject breakdown with averages

## Database Schema

### students Table
```sql
- id (SERIAL PRIMARY KEY)
- name (VARCHAR(255) NOT NULL)
- email (VARCHAR(255) UNIQUE NOT NULL)
- enrollment_date (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)
- grade_level (VARCHAR(50))
```

### results Table
```sql
- id (SERIAL PRIMARY KEY)
- student_id (INTEGER REFERENCES students(id))
- subject (VARCHAR(100) NOT NULL)
- score (DECIMAL(5,2) CHECK: 0-100)
- exam_date (DATE NOT NULL)
- exam_type (VARCHAR(50))
- created_at (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)
```

## Usage Example Workflow

1. **Initialize the database:**
   ```
   Call initDatabase with your connection string
   ```

2. **Add some students:**
   ```
   Call addStudent for each student
   ```

3. **Record exam results:**
   ```
   Call addResult for each exam
   ```

4. **Analyze the data:**
   ```
   - Call getOverallStatistics for a dashboard view
   - Call analyzeSubject to see performance in specific subjects
   - Call getTopStudents to find top performers
   - Call getStudentResults to see individual student performance
   ```

## Development

### Build
```bash
npm run build
```

### Test
```bash
npm test
```

### Run locally
```bash
npm start
```

## Grade Scale Reference

- **Excellent**: 90-100
- **Very Good**: 80-89
- **Good**: 70-79
- **Satisfactory**: 60-69
- **Needs Improvement**: Below 60

## Notes

- All scores must be between 0 and 100
- Email addresses must be unique per student
- Student IDs are auto-generated
- Dates should be in YYYY-MM-DD format
- The database connection uses SSL for security
- Tables are created automatically on first initialization
