const mongoose = require('mongoose')

const timetableSchema = new mongoose.Schema({
  semester:      { type: Number, required: true },
  exam_type:     { type: String, enum: ['Internal', 'External'], required: true },
  subject:       { type: String, required: true },
  date:          { type: Date, required: true },
  time:          { type: String, required: true },
  room:          { type: String },
  academic_year: { type: String, required: true },
}, { timestamps: true })

module.exports = mongoose.model('Timetable', timetableSchema)

