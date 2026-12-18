const mongoose = require('mongoose')

const pyqAnalysisSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  semester: { type: Number, required: true },
  analysis: { type: mongoose.Schema.Types.Mixed, required: true },
  generatedAt: { type: Date, default: Date.now },
  lastPYQUpdatedAt: { type: Date, default: Date.now }
}, { timestamps: true })

module.exports = mongoose.model('PYQAnalysis', pyqAnalysisSchema)
