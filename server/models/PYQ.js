const mongoose = require('mongoose')

const pyqSchema = new mongoose.Schema({
  faculty_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  semester:   { type: Number, required: true },
  subject:    { type: String, required: true },
  year:       { type: String, required: true },
  exam_type:  { type: String, enum: ['Internal', 'External'], default: 'External' },
  title:      { type: String, required: true },
  file_url:   { type: String, required: true },
  file_name:  { type: String },
}, { timestamps: true })

module.exports = mongoose.model('PYQ', pyqSchema)

