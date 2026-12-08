const express = require('express');
const studentStore = require('../storage/studentStore');

const router = express.Router();

/**
 * Parses and validates numeric route :id parameter.
 */
function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Wraps async Express route handlers to forward errors to Express middleware.
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

// GET /api/students?search=...
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const students = await studentStore.getAll(search);
    res.json(students);
  })
);

// GET /api/students/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const student = await studentStore.getById(id);
    if (!student) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    res.json(student);
  })
);

// POST /api/students
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const result = await studentStore.create(req.body);
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }

    res.status(201).json(result.student);
  })
);

// PUT /api/students/:id
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const result = await studentStore.update(id, req.body);
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }

    res.json(result.student);
  })
);

// DELETE /api/students/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const result = await studentStore.remove(id);
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }

    res.json({
      message: 'Student deleted successfully.',
      student: result.student,
    });
  })
);

module.exports = router;
