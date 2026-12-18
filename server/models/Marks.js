const mongoose = require('mongoose')

const marksSchema = new mongoose.Schema({
  student_id:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  faculty_id:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject:        { type: String, required: true },
  semester:       { type: Number, required: true },
  test_type:      { type: String, enum: ['Test 1', 'Test 2', 'Assignment', 'Internal'], required: true },
  marks_obtained: { type: Number, required: true },
  max_marks:      { type: Number, required: true },
  published:      { type: Boolean, default: false },
}, { timestamps: true })

marksSchema.index({ student_id: 1, subject: 1, test_type: 1 }, { unique: true })

module.exports = mongoose.model('Marks', marksSchema)

