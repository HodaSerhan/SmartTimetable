const express = require('express');
const router = express.Router();
const pool = require('../db/pool');

// GET /api/teachers
router.get('/', async (req, res) => {
  try {
    const [teachers] = await pool.query(`
      SELECT t.id, t.name, t.email, t.max_hours_per_day,
             GROUP_CONCAT(s.name ORDER BY s.name SEPARATOR ', ') AS subjects
      FROM teachers t
      LEFT JOIN teacher_subjects ts ON ts.teacher_id = t.id
      LEFT JOIN subjects s ON s.id = ts.subject_id
      GROUP BY t.id
      ORDER BY t.name
    `);
    res.json({ teachers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/teachers/:id
router.get('/:id', async (req, res) => {
  try {
    const [[teacher]] = await pool.query(
      'SELECT * FROM teachers WHERE id = ?', [req.params.id]
    );
    if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
    const [subjects] = await pool.query(`
      SELECT s.id, s.name FROM teacher_subjects ts
      JOIN subjects s ON s.id = ts.subject_id
      WHERE ts.teacher_id = ?
    `, [req.params.id]);
    res.json({ ...teacher, subjects });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
