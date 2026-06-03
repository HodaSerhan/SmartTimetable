/**
 * SmartTimetable Scheduling Engine
 * Algorithm: Bipartite Matching with Constraint-Based Filtering
 * Author: Omri Sarhan
 */

const pool = require('../db/pool');

async function generateSchedule(dateStr) {
  const date = new Date(dateStr);
  const dayOfWeek = date.getDay();

  console.log(`\n🗓  Generating schedule for ${dateStr} (day ${dayOfWeek})`);

  const baseSlots = await getBaseTimetable(dayOfWeek);
  if (baseSlots.length === 0) {
    return { date: dateStr, slots: [], message: 'No base timetable for this day.' };
  }

  const absentIds = await getAbsentTeacherIds(dateStr);
  const unaffected = baseSlots.filter(s => !absentIds.includes(s.teacher_id));
  const affected   = baseSlots.filter(s =>  absentIds.includes(s.teacher_id));

  const graph = await buildCandidateGraph(affected, unaffected, dayOfWeek, absentIds);
  const { matched, unmatched } = bipartiteMatch(graph);

  const finalSchedule = [
    ...unaffected.map(s => ({ ...s, original_teacher_id: s.teacher_id, is_substitution: false, is_cancelled: false })),
    ...matched.map(s => ({ ...s, is_substitution: true, is_cancelled: false })),
    ...unmatched.map(s => ({ ...s, teacher_id: null, original_teacher_id: s.teacher_id, is_substitution: false, is_cancelled: true }))
  ];

  await saveGeneratedSchedule(dateStr, finalSchedule);
  await saveHistory(dateStr, { total: finalSchedule.length, normal: unaffected.length, substituted: matched.length, cancelled: unmatched.length });

  return { date: dateStr, total: finalSchedule.length, normal: unaffected.length, substituted: matched.length, cancelled: unmatched.length, absentTeachers: absentIds, slots: finalSchedule };
}

async function getBaseTimetable(dayOfWeek) {
  const [rows] = await pool.query(`
    SELECT ts.id, ts.class_id, ts.subject_id, ts.teacher_id, ts.room_id, ts.period,
           c.name AS class_name, s.name AS subject_name, t.name AS teacher_name
    FROM timetable_slots ts
    JOIN classes c ON c.id = ts.class_id
    JOIN subjects s ON s.id = ts.subject_id
    JOIN teachers t ON t.id = ts.teacher_id
    WHERE ts.day_of_week = ?
    ORDER BY ts.period, ts.class_id
  `, [dayOfWeek]);
  return rows;
}

async function getAbsentTeacherIds(dateStr) {
  const [rows] = await pool.query('SELECT teacher_id FROM absences WHERE date = ?', [dateStr]);
  return rows.map(r => r.teacher_id);
}

async function buildCandidateGraph(affected, unaffected, dayOfWeek, absentIds) {
  const busyByPeriod = new Map();
  for (const s of unaffected) {
    if (!busyByPeriod.has(s.period)) busyByPeriod.set(s.period, new Set());
    busyByPeriod.get(s.period).add(s.teacher_id);
  }
  const graph = [];
  for (const slot of affected) {
    const busyInPeriod = busyByPeriod.get(slot.period) || new Set();
    const busyIds = [...busyInPeriod, ...absentIds];
    const [candidates] = await pool.query(`
      SELECT t.id, t.name, t.max_hours_per_day,
             COALESCE((SELECT COUNT(*) FROM timetable_slots ts2 WHERE ts2.teacher_id = t.id AND ts2.day_of_week = ?), 0) AS base_load
      FROM teachers t
      JOIN teacher_subjects ts ON ts.teacher_id = t.id AND ts.subject_id = ?
      JOIN teacher_availability ta ON ta.teacher_id = t.id AND ta.day_of_week = ? AND ta.period = ? AND ta.available = TRUE
      WHERE t.id NOT IN (${busyIds.length ? busyIds.join(',') : '0'})
      ORDER BY base_load ASC
    `, [dayOfWeek, slot.subject_id, dayOfWeek, slot.period]);
    graph.push({ slot, candidates });
  }
  return graph;
}

function bipartiteMatch(graph) {
  const sorted = [...graph].sort((a, b) => a.candidates.length - b.candidates.length);
  const assignedByPeriod = new Map();
  const teacherLoadToday = new Map();
  const matched = [], unmatched = [];
  for (const { slot, candidates } of sorted) {
    const usedInPeriod = assignedByPeriod.get(slot.period) || new Set();
    const available = candidates.filter(t => !usedInPeriod.has(t.id));
    if (available.length === 0) { unmatched.push(slot); continue; }
    available.sort((a, b) => ((teacherLoadToday.get(a.id)||0) + a.base_load*0.1) - ((teacherLoadToday.get(b.id)||0) + b.base_load*0.1));
    const chosen = available[0];
    usedInPeriod.add(chosen.id);
    assignedByPeriod.set(slot.period, usedInPeriod);
    teacherLoadToday.set(chosen.id, (teacherLoadToday.get(chosen.id)||0) + 1);
    matched.push({ ...slot, teacher_id: chosen.id, teacher_name: chosen.name, original_teacher_id: slot.teacher_id });
  }
  return { matched, unmatched };
}

async function saveGeneratedSchedule(dateStr, schedule) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM generated_schedule WHERE date = ?', [dateStr]);
    for (const s of schedule) {
      await conn.query(`INSERT INTO generated_schedule (date,class_id,period,subject_id,teacher_id,original_teacher_id,is_substitution,is_cancelled) VALUES (?,?,?,?,?,?,?,?)`,
        [dateStr, s.class_id, s.period, s.subject_id, s.teacher_id||null, s.original_teacher_id||s.teacher_id||null, s.is_substitution?1:0, s.is_cancelled?1:0]);
    }
    await conn.commit();
  } catch (err) { await conn.rollback(); throw err; }
  finally { conn.release(); }
}

async function saveHistory(dateStr, stats) {
  try {
    const [absentRows] = await pool.query(`SELECT t.name FROM absences a JOIN teachers t ON t.id = a.teacher_id WHERE a.date = ?`, [dateStr]);
    const absentNames = absentRows.map(r => r.name).join(', ');
    await pool.query(`
      INSERT INTO schedule_history (date, total_slots, normal_count, substituted_count, cancelled_count, absent_teachers)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE generated_at=CURRENT_TIMESTAMP, total_slots=VALUES(total_slots),
        normal_count=VALUES(normal_count), substituted_count=VALUES(substituted_count),
        cancelled_count=VALUES(cancelled_count), absent_teachers=VALUES(absent_teachers)
    `, [dateStr, stats.total, stats.normal, stats.substituted, stats.cancelled, absentNames]);
  } catch (err) { console.error('History save error:', err.message); }
}

module.exports = { generateSchedule };
