const express = require('express');
const router = express.Router();
const pool = require('../db/pool');

// GET /api/timetable/:day  (0=Sun..5=Fri)
router.get('/:day', async (req, res) => {
  const day = parseInt(req.params.day);
  if (isNaN(day) || day < 0 || day > 5) {
    return res.status(400).json({ error: 'Invalid day. Use 0 (Sun) to 5 (Fri).' });
  }
  try {
    const [rows] = await pool.query(`
      SELECT ts.id, ts.period, ts.day_of_week,
             c.id AS class_id, c.name AS class_name,
             s.id AS subject_id, s.name AS subject_name,
             t.id AS teacher_id, t.name AS teacher_name,
             r.name AS room_name
      FROM timetable_slots ts
      JOIN classes c ON c.id = ts.class_id
      JOIN subjects s ON s.id = ts.subject_id
      JOIN teachers t ON t.id = ts.teacher_id
      LEFT JOIN rooms r ON r.id = ts.room_id
      WHERE ts.day_of_week = ?
      ORDER BY ts.period, c.name
    `, [day]);
    res.json({ day, slots: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/timetable/date/:date  — get generated schedule for a date
router.get('/date/:date', async (req, res) => {
  const { date } = req.params;
  try {
    const [rows] = await pool.query(`
      SELECT gs.id, gs.period, gs.is_substitution, gs.is_cancelled,
             c.id AS class_id, c.name AS class_name,
             s.id AS subject_id, s.name AS subject_name,
             t.id AS teacher_id, t.name AS teacher_name,
             ot.name AS original_teacher_name
      FROM generated_schedule gs
      JOIN classes c ON c.id = gs.class_id
      JOIN subjects s ON s.id = gs.subject_id
      LEFT JOIN teachers t ON t.id = gs.teacher_id
      LEFT JOIN teachers ot ON ot.id = gs.original_teacher_id
      WHERE gs.date = ?
      ORDER BY gs.period, c.name
    `, [date]);
    res.json({ date, slots: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
