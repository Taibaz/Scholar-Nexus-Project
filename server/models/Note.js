const mongoose = require('mongoose')

const noteSchema = new mongoose.Schema({
  faculty_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  semester:   { type: Number, required: true },
  subject:    { type: String, required: true },
  module:     { type: Number, required: true },
  title:      { type: String, required: true },
  file_url:   { type: String, required: true },
  file_name:  { type: String },
  ai_summary: { type: String },
  downloads:  { type: Number, default: 0 },
}, { timestamps: true })

module.exports = mongoose.model('Note', noteSchema)

