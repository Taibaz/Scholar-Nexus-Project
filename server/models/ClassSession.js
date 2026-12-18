const mongoose = require('mongoose')

const classSessionSchema = new mongoose.Schema({
  faculty_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  semester: { type: Number, required: true },
  date: { type: Date, required: true },
  session_type: { type: String, enum: ['regular', 'cancelled'], default: 'regular' },
  cancel_reason: { type: String, default: '' },
  topic: { type: String, default: '' },
  present_count: { type: Number, default: 0 },
  absent_count: { type: Number, default: 0 },
  late_count: { type: Number, default: 0 },
  total_students: { type: Number, default: 0 },
}, { timestamps: true })

classSessionSchema.index({ faculty_id: 1, subject: 1, date: 1 }, { unique: true })

module.exports = mongoose.model('ClassSession', classSessionSchema)
