const mongoose = require('mongoose')

const scholarshipSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  provider: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  eligibility: { type: String, trim: true },
  last_date: { type: Date, required: true },
  apply_link: { type: String, trim: true },
  description: { type: String, trim: true },
}, { timestamps: true })

module.exports = mongoose.model('Scholarship', scholarshipSchema)
