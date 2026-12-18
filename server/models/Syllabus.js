const mongoose = require('mongoose')

const syllabusSchema = new mongoose.Schema({
  faculty_id:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  semester:      { type: Number, required: true },
  subject:       { type: String, required: true },
  academic_year: { type: String, required: true },
  file_url:      { type: String, required: true },
  file_name:     { type: String },
}, { timestamps: true })

module.exports = mongoose.model('Syllabus', syllabusSchema)

