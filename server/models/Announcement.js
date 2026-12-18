const mongoose = require('mongoose')

const announcementSchema = new mongoose.Schema({
  title:           { type: String, required: true },
  body:            { type: String, required: true },
  posted_by:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  posted_by_role:  { type: String, enum: ['admin', 'faculty'] },
  posted_by_name:  { type: String },
  target_semester: { type: Number },
}, { timestamps: true })

module.exports = mongoose.model('Announcement', announcementSchema)

