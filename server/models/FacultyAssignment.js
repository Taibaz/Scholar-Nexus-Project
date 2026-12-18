const mongoose = require('mongoose')

const facultyAssignmentSchema = new mongoose.Schema({
  faculty_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  semester: {
    type: Number,
    required: true
  },
  subject_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  academic_year: {
    type: String,
    required: true
  }
}, { timestamps: true })

// Prevent duplicate assignments
facultyAssignmentSchema.index(
  { faculty_id: 1, subject_id: 1, academic_year: 1 },
  { unique: true }
)

module.exports = mongoose.model('FacultyAssignment', facultyAssignmentSchema)
