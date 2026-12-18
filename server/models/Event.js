const mongoose = require('mongoose')

const eventSchema = new mongoose.Schema({
  title:               { type: String, required: true },
  description:         { type: String, required: true },
  date:                { type: Date, required: true },
  venue:               { type: String },
  poster_url:          { type: String },
  registration_link:   { type: String },
  registered_students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  created_by:          { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

module.exports = mongoose.model('Event', eventSchema)

