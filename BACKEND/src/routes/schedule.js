const express = require('express');
const router = express.Router();
const { generateSchedule } = require('../scheduler/engine');

// POST /api/schedule/generate
// Body: { date: "2025-03-15" }
router.post('/generate', async (req, res) => {
  const { date } = req.body;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Invalid date. Format: YYYY-MM-DD' });
  }
  try {
    const result = await generateSchedule(date);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Generate error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
