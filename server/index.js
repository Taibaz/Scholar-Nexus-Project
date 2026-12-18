





const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { seedAdminIfConfigured } = require('./utils/seedAdmin')
const { protect, allowRoles } = require('./middleware/auth')
const path = require('path')

dotenv.config();
connectDB();
seedAdminIfConfigured().catch(() => {})

const app = express();
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
])

app.use(cors({
  origin(origin, callback) {
    // allow REST tools / same-origin; block unknown browser origins
    if (!origin || allowedOrigins.has(origin)) return callback(null, true)
    if (/^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return callback(null, true)
    return callback(new Error('Not allowed by CORS'))
  },
  credentials: true,
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

app.get('/', (req, res) => {
  res.json({ message: 'Sharanbasva University API Running!' });
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/adminBulk'))
app.use('/api/admin', require('./routes/admin'))
app.use('/api/admin/subjects', protect, allowRoles('admin'), require('./routes/adminSubjectRoutes'))
app.use('/api/faculty', require('./routes/faculty'))
app.use('/api/notes', require('./routes/notes'))
app.use('/api/pyq', require('./routes/pyq'))
app.use('/api/syllabus', require('./routes/syllabus'))
app.use('/api/attendance', require('./routes/attendance'))
app.use('/api/marks', require('./routes/marks'))
app.use('/api/timetable', require('./routes/timetable'))
app.use('/api/events', require('./routes/events'))
app.use('/api/announcements', require('./routes/announcements'))
app.use('/api/ai', require('./routes/ai'))
app.use('/api/scholarships', require('./routes/scholarships'))

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
