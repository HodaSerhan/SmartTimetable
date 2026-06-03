const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

app.use(cors({
  origin: 'http://localhost:4200',
  credentials: true
}));
app.use(express.json());

app.use('/api/auth',      require('./routes/auth'));
app.use('/api/timetable', require('./routes/timetable'));
app.use('/api/schedule',  require('./routes/schedule'));
app.use('/api/absences',  require('./routes/absences'));
app.use('/api/teachers',  require('./routes/teachers'));
app.use('/api/email',     require('./routes/email'));
app.use('/api/history',   require('./routes/history'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', project: 'SmartTimetable', author: 'Omri Sarhan' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 SmartTimetable backend running on http://localhost:${PORT}`);
});
