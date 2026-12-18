const mongoose = require('mongoose')

const subjectSchema = new mongoose.Schema({

  subject_name: {
    type: String,
    required: true
  },

  subject_code: {
    type: String,
    required: true,
    unique: true
  },

  semester: {
    type: Number,
    required: true
  },

  credits: {
    type: Number,
    default: 4
  },

  type: {
    type: String,
    enum: ['Theory', 'Lab'],
    default: 'Theory'
  },

  faculty_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  academic_year: {
    type: String
  }

}, {
  timestamps: true
})

module.exports = mongoose.model(
  'Subject',
  subjectSchema
)