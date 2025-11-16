import { Pool } from 'pg';

// Initialize connection pool for Neon PostgreSQL
let pool: Pool | null = null;

export function initializeDatabase(connectionString: string) {
  if (pool) {
    return pool;
  }

  pool = new Pool({
    connectionString,
    ssl: {
      rejectUnauthorized: false,
    },
  });

  return pool;
}

export function getPool(): Pool {
  if (!pool) {
    throw new Error('Database not initialized. Call initializeDatabase first with your Neon connection string.');
  }
  return pool;
}

// Create tables if they don't exist
export async function setupTables() {
  const pool = getPool();
  
  // Create students table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      grade_level VARCHAR(50)
    )
  `);

  // Create results table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS results (
      id SERIAL PRIMARY KEY,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      subject VARCHAR(100) NOT NULL,
      score DECIMAL(5,2) NOT NULL CHECK (score >= 0 AND score <= 100),
      exam_date DATE NOT NULL,
      exam_type VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create index for better query performance
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_results_student_id ON results(student_id)
  `);
  
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_results_subject ON results(subject)
  `);
}

export async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
