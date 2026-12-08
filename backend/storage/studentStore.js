const { pool } = require('../config/db');

const STUDENT_COLUMNS = 'id, name, email, phone, course, age, address';

/**
 * Validates and normalizes incoming student data.
 * Returns { error } on validation failure, or { data } on success.
 */
function validateStudentPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { error: 'Request body must be a JSON object.' };
  }

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const course = typeof payload.course === 'string' ? payload.course.trim() : '';
  const address = typeof payload.address === 'string' ? payload.address.trim() : '';
  const age = Number(payload.age);

  if (!name) return { error: 'Name is required.' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'A valid email is required.' };
  }
  if (!phone) return { error: 'Phone is required.' };
  if (!course) return { error: 'Course is required.' };
  if (!Number.isInteger(age) || age < 15 || age > 60) {
    return { error: 'Age must be a whole number between 15 and 60.' };
  }

  return {
    data: { name, email, phone, course, age, address },
  };
}

async function getAll(searchQuery = '') {
  const q = searchQuery.trim();
  if (!q) {
    const [rows] = await pool.query(
      `SELECT ${STUDENT_COLUMNS} FROM students ORDER BY id ASC`
    );
    return rows;
  }

  const pattern = `%${q}%`;
  const [rows] = await pool.query(
    `SELECT ${STUDENT_COLUMNS} FROM students WHERE name LIKE ? OR email LIKE ? ORDER BY id ASC`,
    [pattern, pattern]
  );
  return rows;
}

async function getById(id) {
  const [rows] = await pool.query(
    `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function create(payload) {
  const { error, data } = validateStudentPayload(payload);
  if (error) return { status: 400, error };

  try {
    const [result] = await pool.query(
      'INSERT INTO students (name, email, phone, course, age, address) VALUES (?, ?, ?, ?, ?, ?)',
      [data.name, data.email, data.phone, data.course, data.age, data.address]
    );

    const student = await getById(result.insertId);
    return { status: 201, student };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return { status: 409, error: 'A student with this email already exists.' };
    }
    throw err;
  }
}

async function update(id, payload) {
  const { error, data } = validateStudentPayload(payload);
  if (error) return { status: 400, error };

  try {
    const [result] = await pool.query(
      'UPDATE students SET name = ?, email = ?, phone = ?, course = ?, age = ?, address = ? WHERE id = ?',
      [data.name, data.email, data.phone, data.course, data.age, data.address, id]
    );

    if (result.affectedRows === 0) {
      return { status: 404, error: 'Student not found.' };
    }

    const updatedStudent = await getById(id);
    return { status: 200, student: updatedStudent };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return { status: 409, error: 'A student with this email already exists.' };
    }
    throw err;
  }
}

async function remove(id) {
  const existing = await getById(id);
  if (!existing) {
    return { status: 404, error: 'Student not found.' };
  }

  await pool.query('DELETE FROM students WHERE id = ?', [id]);
  return { status: 200, student: existing };
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
};
