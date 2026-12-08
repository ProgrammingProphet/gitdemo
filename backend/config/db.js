const mysql = require('mysql2/promise');

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = Number(process.env.DB_PORT) || 3306;
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD ?? '';
const DB_NAME = process.env.DB_NAME || 'student_management';

// Validate database identifier to prevent SQL injection in CREATE DATABASE
if (!/^[a-zA-Z0-9_]+$/.test(DB_NAME)) {
  throw new Error(`Invalid DB_NAME "${DB_NAME}". Use only letters, numbers, and underscores.`);
}

const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const DEFAULT_STUDENTS = [
  ['Alice Johnson', 'alice@example.com', '9876543210', 'B.Tech CSE', 20, 'Delhi'],
  ['Bob Smith', 'bob@example.com', '9123456780', 'BCA', 19, 'Mumbai'],
];

/**
 * Ensures the MySQL database, students table, and initial seed rows exist.
 */
async function initDatabase() {
  const bootstrapConn = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
  });

  try {
    await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
  } finally {
    await bootstrapConn.end();
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      phone VARCHAR(50) NOT NULL,
      course VARCHAR(100) NOT NULL,
      age INT NOT NULL,
      address VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  const [rows] = await pool.query('SELECT COUNT(*) AS count FROM students');
  if (rows[0].count === 0) {
    await pool.query(
      'INSERT INTO students (name, email, phone, course, age, address) VALUES ?',
      [DEFAULT_STUDENTS]
    );
  }
}

module.exports = {
  pool,
  initDatabase,
};
