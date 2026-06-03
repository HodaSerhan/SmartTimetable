const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const { sendScheduleToTeacher } = require('../services/emailService');

// POST /api/email/send
// Body: { date: "2025-03-15" }
router.post('/send', async (req, res) => {
  const { date } = req.body;
  if (!date) return res.status(400).json({ error: 'Date required' });

  try {
    // Get all teachers who have slots on this date
    const [teacherSlots] = await pool.query(`
      SELECT DISTINCT t.id AS teacher_id, t.name, t.email
      FROM generated_schedule gs
      JOIN teachers t ON t.id = gs.teacher_id
      WHERE gs.date = ? AND gs.is_cancelled = FALSE
    `, [date]);

    if (teacherSlots.length === 0) {
      return res.status(404).json({ error: 'No generated schedule found for this date. Please generate first.' });
    }

    const results = [];

    for (const teacher of teacherSlots) {
      // Get this teacher's slots for the day
      const [slots] = await pool.query(`
        SELECT gs.period, gs.is_substitution,
               c.name AS class_name, s.name AS subject_name
        FROM generated_schedule gs
        JOIN classes c ON c.id = gs.class_id
        JOIN subjects s ON s.id = gs.subject_id
        WHERE gs.date = ? AND gs.teacher_id = ? AND gs.is_cancelled = FALSE
        ORDER BY gs.period
      `, [date, teacher.teacher_id]);

      try {
        await sendScheduleToTeacher(teacher, date, slots);
        results.push({ teacher: teacher.name, email: teacher.email, status: 'sent' });
        console.log(`📧 Email sent to ${teacher.name} (${teacher.email})`);
      } catch (emailErr) {
        results.push({ teacher: teacher.name, email: teacher.email, status: 'failed', error: emailErr.message });
        console.error(`❌ Failed to send to ${teacher.name}:`, emailErr.message);
      }
    }

    res.json({
      success: true,
      date,
      total: results.length,
      sent: results.filter(r => r.status === 'sent').length,
      failed: results.filter(r => r.status === 'failed').length,
      results
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
