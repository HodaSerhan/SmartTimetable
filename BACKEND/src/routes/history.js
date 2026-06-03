const express = require('express');
const router = express.Router();
const pool = require('../db/pool');

// GET /api/history?month=2026-04
router.get('/', async (req, res) => {
  const { month } = req.query;
  try {
    let query = `
      SELECT h.*,
             GROUP_CONCAT(DISTINCT t.name ORDER BY t.name SEPARATOR ', ') AS absent_teacher_names
      FROM schedule_history h
      LEFT JOIN absences a ON a.date = h.date
      LEFT JOIN teachers t ON t.id = a.teacher_id
    `;
    const params = [];
    if (month) {
      query += ' WHERE DATE_FORMAT(h.date, "%Y-%m") = ?';
      params.push(month);
    }
    query += ' GROUP BY h.id ORDER BY h.date DESC';

    const [rows] = await pool.query(query, params);
    res.json({ history: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/history/months — list of available months
router.get('/months', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT DISTINCT DATE_FORMAT(date, '%Y-%m') AS month,
             COUNT(*) AS days_count
      FROM schedule_history
      GROUP BY month
      ORDER BY month DESC
    `);
    res.json({ months: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/history/:date — full schedule for a specific date
router.get('/:date', async (req, res) => {
  const { date } = req.params;
  try {
    const [slots] = await pool.query(`
      SELECT gs.period, gs.is_substitution, gs.is_cancelled,
             c.name AS class_name,
             s.name AS subject_name,
             t.name AS teacher_name,
             ot.name AS original_teacher_name
      FROM generated_schedule gs
      JOIN classes c ON c.id = gs.class_id
      JOIN subjects s ON s.id = gs.subject_id
      LEFT JOIN teachers t ON t.id = gs.teacher_id
      LEFT JOIN teachers ot ON ot.id = gs.original_teacher_id
      WHERE gs.date = ?
      ORDER BY gs.period, c.name
    `, [date]);

    const [absences] = await pool.query(`
      SELECT t.name FROM absences a
      JOIN teachers t ON t.id = a.teacher_id
      WHERE a.date = ?
    `, [date]);

    res.json({ date, slots, absences: absences.map(a => a.name) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
