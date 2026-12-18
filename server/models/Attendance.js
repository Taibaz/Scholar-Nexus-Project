const mongoose = require('mongoose')

const attendanceSchema = new mongoose.Schema({
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  faculty_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject:    { type: String, required: true },
  semester:   { type: Number, required: true },
  date:       { type: Date, required: true },
  status:     { type: String, enum: ['P', 'A', 'L'], required: true },
}, { timestamps: true })

attendanceSchema.index({ student_id: 1, subject: 1, date: 1 }, { unique: true })

module.exports = mongoose.model('Attendance', attendanceSchema)

