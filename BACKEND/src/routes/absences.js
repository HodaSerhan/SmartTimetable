const express = require('express');
const router = express.Router();
const pool = require('../db/pool');

// GET /api/absences/:date
router.get('/:date', async (req, res) => {
  const { date } = req.params;
  try {
    const [rows] = await pool.query(`
      SELECT a.id, a.date, t.id AS teacher_id, t.name AS teacher_name, t.email
      FROM absences a
      JOIN teachers t ON t.id = a.teacher_id
      WHERE a.date = ?
    `, [date]);
    res.json({ date, absences: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/absences
// Body: { date: "2025-03-15", teacher_ids: [1, 3, 5] }
router.post('/', async (req, res) => {
  const { date, teacher_ids } = req.body;
  if (!date || !Array.isArray(teacher_ids) || teacher_ids.length === 0) {
    return res.status(400).json({ error: 'Provide date and teacher_ids array.' });
  }
  try {
    for (const tid of teacher_ids) {
      await pool.query(
        'INSERT IGNORE INTO absences (teacher_id, date) VALUES (?, ?)',
        [tid, date]
      );
    }
    res.json({ success: true, message: `Recorded ${teacher_ids.length} absence(s) for ${date}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/absences
// Body: { date: "2025-03-15", teacher_id: 3 }
router.delete('/', async (req, res) => {
  const { date, teacher_id } = req.body;
  try {
    await pool.query(
      'DELETE FROM absences WHERE date = ? AND teacher_id = ?',
      [date, teacher_id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
