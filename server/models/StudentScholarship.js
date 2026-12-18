const mongoose = require('mongoose')

const studentScholarshipSchema = new mongoose.Schema({
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  scholarship_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Scholarship', required: true },
  status: { 
    type: String, enum: ['Applied', 'Under Review', 'Approved', 'Rejected'], default: 'Applied' },
  amount_received: { type: Number, min: 0, default: 0 },
}, { timestamps: true })

// Prevent duplicate applications for the same scholarship
studentScholarshipSchema.index({ student_id: 1, scholarship_id: 1 }, { unique: true })

module.exports = mongoose.model('StudentScholarship', studentScholarshipSchema)
