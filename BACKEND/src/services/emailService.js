const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

/**
 * Build HTML table for a single teacher's schedule
 */
function buildTeacherScheduleHTML(teacherName, date, slots) {
  const dayLabel = new Date(date).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  const rows = slots.map(s => `
    <tr style="background:${s.is_substitution ? '#fff8e1' : '#fff'}">
      <td style="padding:8px 12px;border:1px solid #ddd">${s.period}</td>
      <td style="padding:8px 12px;border:1px solid #ddd">${s.class_name}</td>
      <td style="padding:8px 12px;border:1px solid #ddd">${s.subject_name}</td>
      <td style="padding:8px 12px;border:1px solid #ddd;color:${s.is_substitution ? '#e65100' : '#2e7d32'}">
        ${s.is_substitution ? '⚠️ Substitution' : '✅ Regular'}
      </td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <body style="font-family:Arial,sans-serif;color:#333;max-width:600px;margin:0 auto">
      <div style="background:#1976d2;color:white;padding:20px;border-radius:8px 8px 0 0">
        <h2 style="margin:0">📅 SmartTimetable</h2>
        <p style="margin:4px 0 0">Schedule for ${dayLabel}</p>
      </div>
      <div style="padding:20px;border:1px solid #ddd;border-top:none;border-radius:0 0 8px 8px">
        <p>Hello <strong>${teacherName}</strong>,</p>
        <p>Here is your updated schedule for today:</p>
        <table style="width:100%;border-collapse:collapse;margin-top:12px">
          <thead>
            <tr style="background:#e3f2fd">
              <th style="padding:8px 12px;border:1px solid #ddd;text-align:left">Period</th>
              <th style="padding:8px 12px;border:1px solid #ddd;text-align:left">Class</th>
              <th style="padding:8px 12px;border:1px solid #ddd;text-align:left">Subject</th>
              <th style="padding:8px 12px;border:1px solid #ddd;text-align:left">Status</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        ${slots.some(s => s.is_substitution) 
          ? '<p style="color:#e65100;margin-top:12px">⚠️ You have substitution lessons today. Please check highlighted rows.</p>' 
          : ''}
        <p style="color:#888;font-size:12px;margin-top:24px">Sent by SmartTimetable System — Atid Yarka College</p>
      </div>
    </body>
    </html>
  `;
}

/**
 * Send schedule email to a single teacher
 */
async function sendScheduleToTeacher(teacher, date, slots) {
  if (!teacher.email) return { skipped: true, reason: 'No email' };

  const html = buildTeacherScheduleHTML(teacher.name, date, slots);

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'SmartTimetable <noreply@school.edu>',
    to: teacher.email,
    subject: `Your Schedule for ${date}`,
    html
  });

  return { sent: true };
}

module.exports = { sendScheduleToTeacher };
