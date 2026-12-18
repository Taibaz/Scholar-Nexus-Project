





const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  full_name: { type: String, required: true, trim: true },
  email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:  { type: String, required: true },
  role:      { type: String, enum: ['student', 'faculty', 'admin'], required: true },

  // Student only
  usn:      { type: String, unique: true, sparse: true, uppercase: true, trim: true },
  phone:    { type: String, trim: true },
  semester: { type: Number },
  status:   { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },

  // Faculty basic — admin adds
  fac_code:    { type: String, sparse: true, trim: true },
  designation: { type: String, default: 'Assistant Professor' },

  // Faculty profile — faculty fills themselves
  profile_complete: { type: Boolean, default: false },
  bio:              { type: String },
  photo_url:        { type: String },
  graduation:       { type: String },
  experience:       { type: String },
  cabin:            { type: String },
  specialization:   { type: String },
  show_phone:       { type: Boolean, default: false },
  publications:     { type: String },

  // Faculty teaching — faculty updates every year
  subjects:       [{ type: String }],
  semesters:      [{ type: Number }],
  academic_years: [{ type: String }],

}, { timestamps: true })

module.exports = mongoose.model('User', userSchema)