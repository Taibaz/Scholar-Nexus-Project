const express = require('express')
const router  = express.Router()
const bcrypt  = require('bcryptjs')
const User    = require('../models/User')
const Note = require('../models/Note')
const PYQ = require('../models/PYQ')
const Syllabus = require('../models/Syllabus')
const Attendance = require('../models/Attendance')
const Event = require('../models/Event')
const Announcement = require('../models/Announcement')
const Subject = require('../models/Subject')
const FacultyAssignment = require('../models/FacultyAssignment')
const Scholarship = require('../models/Scholarship')
const StudentScholarship = require('../models/StudentScholarship')
const { protect, allowRoles } = require('../middleware/auth')

const adminOnly = [protect, allowRoles('admin')]
// GET — Pending student requests
router.get('/pending-students', ...adminOnly, async (req, res) => {
  try {
    const pending = await User.find({ role: 'student', status: 'pending' })
      .select('-password').sort({ createdAt: -1 })
    res.json(pending)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// POST — Approve or Reject student
router.post('/approve-student/:id', ...adminOnly, async (req, res) => {
  try {
    const { action } = req.body // 'approved' or 'rejected'
    if (!['approved', 'rejected'].includes(String(action)))
      return res.status(400).json({ message: 'Invalid action' })
    const student = await User.findByIdAndUpdate(
      req.params.id,
      { status: action },
      { new: true }
    ).select('-password')
    if (!student) return res.status(404).json({ message: 'Student not found' })
    res.json({ message: `Student ${action} successfully`, student })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// PATCH — Bulk approve all pending
router.patch('/approve-all', ...adminOnly, async (req, res) => {
  try {
    await User.updateMany({ role: 'student', status: 'pending' }, { status: 'approved' })
    res.json({ message: 'All pending students approved!' })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// GET all faculty
router.get('/faculty', ...adminOnly, async (req, res) => {
  try {
    const faculty = await User.find({ role: 'faculty' }).select('-password')
    res.json(faculty)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// ADD faculty
// ADD faculty
router.post('/faculty', ...adminOnly, async (req, res) => {
  try {
    const { full_name, email, password, phone, fac_code, designation } = req.body
    if (!full_name || !email || !password || !fac_code)
      return res.status(400).json({ message: 'Missing required fields' })

    const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { fac_code }] })
    if (exists) return res.status(400).json({ message: 'Email or Faculty Code already exists' })

    const hashed = await bcrypt.hash(password, 10)

    const faculty = await User.create({
      full_name,
      email: email.toLowerCase(),
      phone: phone || '',
      fac_code,
      designation:    designation || 'Assistant Professor',
      password:       hashed,
      role:           'faculty',
      status:         'approved'
    })

    res.status(201).json({ message: 'Faculty added!', faculty })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})




// UPDATE faculty
router.put('/faculty/:id', ...adminOnly, async (req, res) => {
  try {
    const update = { ...req.body }
    delete update.password
    const faculty = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('-password')
    res.json({ message: 'Faculty updated!', faculty })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// PATCH — reset faculty password (admin sets login password)
router.patch('/faculty/:id/password', ...adminOnly, async (req, res) => {
  try {
    const { password } = req.body
    if (!password || password.length < 8)
      return res.status(400).json({ message: 'Password must be at least 8 characters' })
    const faculty = await User.findOne({ _id: req.params.id, role: 'faculty' })
    if (!faculty) return res.status(404).json({ message: 'Faculty not found' })
    faculty.password = await bcrypt.hash(password, 10)
    await faculty.save()
    res.json({ message: 'Faculty password updated' })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// DELETE faculty
router.delete('/faculty/:id', ...adminOnly, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id)
    res.json({ message: 'Faculty removed!' })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// GET all students (optional ?semester=3)
router.get('/students', ...adminOnly, async (req, res) => {
  try {
    const query = { role: 'student' }
    if (req.query.semester) query.semester = Number(req.query.semester)
    const students = await User.find(query).select('-password').sort({ usn: 1 })
    res.json(students)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// POST — add single student (admin, pre-approved)
router.post('/students', ...adminOnly, async (req, res) => {
  try {
    const { full_name, email, password, usn, phone, semester } = req.body
    const { validateUSN, validatePassword } = require('../utils/validators')
    if (!full_name || !email || !password || !usn || !semester)
      return res.status(400).json({ message: 'Missing required fields' })
    if (!validateUSN(usn))
      return res.status(400).json({ message: 'Invalid USN format (e.g. SG23BCA160)' })
    const pwdCheck = validatePassword(password, usn)
    if (!pwdCheck.valid)
      return res.status(400).json({ message: pwdCheck.errors.join(', ') })

    const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { usn: usn.toUpperCase() }] })
    if (exists) return res.status(400).json({ message: 'Email or USN already exists' })

    const hashed = await bcrypt.hash(password, 10)
    const student = await User.create({
      full_name,
      email: email.toLowerCase(),
      usn: usn.toUpperCase(),
      phone: phone || '',
      password: hashed,
      role: 'student',
      semester: Number(semester),
      status: 'approved',
    })
    res.status(201).json({ message: 'Student added', student: await User.findById(student._id).select('-password') })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// DELETE student
router.delete('/students/:id', ...adminOnly, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id)
    res.json({ message: 'Student removed!' })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// GET /api/admin/analytics
router.get('/analytics', ...adminOnly, async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' })
    const totalFaculty = await User.countDocuments({ role: 'faculty' })
    const pendingStudents = await User.countDocuments({ role: 'student', status: 'pending' })

    const bySemesterAgg = await User.aggregate([
      { $match: { role: 'student' } },
      { $group: { _id: '$semester', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ])
    const studentsBySemester = bySemesterAgg.map(r => ({ semester: r._id, count: r.count }))

    const uploads = {
      notes: await Note.countDocuments(),
      pyq: await PYQ.countDocuments(),
      syllabus: await Syllabus.countDocuments(),
    }

    // defaulters: any subject below 75 (computed from Attendance)
    const attendance = await Attendance.find({}).select('student_id subject status').lean()
    const stats = new Map() // key: studentId|subject -> {p,a,l,t}
    for (const a of attendance) {
      const key = `${a.student_id}|${a.subject}`
      if (!stats.has(key)) stats.set(key, { student_id: String(a.student_id), subject: a.subject, present: 0, absent: 0, late: 0, total: 0 })
      const s = stats.get(key)
      s.total += 1
      if (a.status === 'P') s.present += 1
      else if (a.status === 'A') s.absent += 1
      else if (a.status === 'L') s.late += 1
    }
    const defaulterStudentIds = new Set()
    for (const s of stats.values()) {
      const pct = s.total ? ((s.present + s.late * 0.5) / s.total) * 100 : 0
      if (pct < 75) defaulterStudentIds.add(s.student_id)
    }
    const defaulters = await User.find({ _id: { $in: Array.from(defaulterStudentIds) }, role: 'student' })
      .select('full_name usn semester')
      .sort({ semester: 1, usn: 1 })

    const recentRegistrations = await User.find({ role: 'student' })
      .select('full_name usn email semester status createdAt')
      .sort({ createdAt: -1 })
      .limit(10)

    res.json({
      totals: { students: totalStudents, faculty: totalFaculty, pendingStudents },
      studentsBySemester,
      uploads,
      defaulters,
      recentRegistrations,
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/admin/events
router.post('/events', ...adminOnly, async (req, res) => {
  try {
    const { title, description, date, venue, poster_url, registration_link } = req.body
    const d = date ? new Date(date) : null
    if (!title || !description || !d) return res.status(400).json({ message: 'Missing required fields' })
    const ev = await Event.create({
      title: String(title),
      description: String(description),
      date: d,
      venue: venue ? String(venue) : '',
      poster_url: poster_url ? String(poster_url) : '',
      registration_link: registration_link ? String(registration_link) : '',
      created_by: req.user.id,
    })
    res.status(201).json({ message: 'Event created', event: ev })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// GET /api/admin/events
router.get('/events', ...adminOnly, async (req, res) => {
  try {
    const rows = await Event.find({}).sort({ date: 1 })
    res.json(rows)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// DELETE /api/admin/events/:id
router.delete('/events/:id', ...adminOnly, async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id)
    res.json({ message: 'Event deleted' })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// POST /api/admin/announcements
router.post('/announcements', ...adminOnly, async (req, res) => {
  try {
    const { title, body, target_semester } = req.body
    if (!title || !body) return res.status(400).json({ message: 'Title and body are required' })
    const ann = await Announcement.create({
      title: String(title),
      body: String(body),
      posted_by: req.user.id,
      posted_by_role: 'admin',
      posted_by_name: req.user.name,
      target_semester: target_semester ? Number(target_semester) : undefined,
    })
    res.status(201).json({ message: 'Announcement posted', announcement: ann })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// GET /api/admin/announcements
router.get('/announcements', ...adminOnly, async (req, res) => {
  try {
    const rows = await Announcement.find({}).sort({ createdAt: -1 })
    res.json(rows)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// DELETE /api/admin/announcements/:id
router.delete('/announcements/:id', ...adminOnly, async (req, res) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id)
    res.json({ message: 'Announcement deleted' })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// GET /api/admin/faculty-assignments
router.get('/faculty-assignments', ...adminOnly, async (req, res) => {
  try {
    const assignments = await FacultyAssignment.find({})
      .populate('faculty_id', 'full_name fac_code')
      .populate('subject_id', 'subject_name subject_code semester')
      .sort({ createdAt: -1 })
    res.json(assignments)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// POST /api/admin/faculty-assignments
router.post('/faculty-assignments', ...adminOnly, async (req, res) => {
  try {
    const { faculty_id, semester, subject_id, academic_year } = req.body
    if (!faculty_id || !semester || !subject_id || !academic_year)
      return res.status(400).json({ message: 'Missing required fields' })

    const subject = await Subject.findById(subject_id)
    if (!subject) return res.status(404).json({ message: 'Subject not found' })

    const faculty = await User.findOne({ _id: faculty_id, role: 'faculty' })
    if (!faculty) return res.status(404).json({ message: 'Faculty not found' })

    const assignment = await FacultyAssignment.create({
      faculty_id,
      semester: Number(semester),
      subject_id,
      academic_year: String(academic_year)
    })

    await assignment.populate('faculty_id', 'full_name fac_code')
    await assignment.populate('subject_id', 'subject_name subject_code semester')

    res.status(201).json({ message: 'Faculty assigned successfully', assignment })
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ message: 'Duplicate assignment exists' })
    } else {
      res.status(500).json({ message: err.message })
    }
  }
})

// DELETE /api/admin/faculty-assignments/:id
router.delete('/faculty-assignments/:id', ...adminOnly, async (req, res) => {
  try {
    await FacultyAssignment.findByIdAndDelete(req.params.id)
    res.json({ message: 'Assignment deleted' })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// Scholarship endpoints
// GET /api/admin/scholarships
router.get('/scholarships', ...adminOnly, async (req, res) => {
  try {
    const scholarships = await Scholarship.find().sort({ createdAt: -1 })
    res.json(scholarships)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// POST /api/admin/scholarships
router.post('/scholarships', ...adminOnly, async (req, res) => {
  try {
    const { name, provider, amount, eligibility, last_date, apply_link, description } = req.body
    if (!name || !provider || !amount || !last_date)
      return res.status(400).json({ message: 'Missing required fields' })

    const scholarship = await Scholarship.create({
      name, provider, amount, eligibility, last_date, apply_link, description
    })
    res.status(201).json({ message: 'Scholarship created', scholarship })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// PUT /api/admin/scholarships/:id
router.put('/scholarships/:id', ...adminOnly, async (req, res) => {
  try {
    const scholarship = await Scholarship.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!scholarship) return res.status(404).json({ message: 'Scholarship not found' })
    res.json({ message: 'Scholarship updated', scholarship })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// DELETE /api/admin/scholarships/:id
router.delete('/scholarships/:id', ...adminOnly, async (req, res) => {
  try {
    await Scholarship.findByIdAndDelete(req.params.id)
    res.json({ message: 'Scholarship deleted' })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// GET /api/admin/scholarships/applications
router.get('/scholarships/applications', ...adminOnly, async (req, res) => {
  try {
    const applications = await StudentScholarship.find()
      .populate('student_id', 'full_name usn email')
      .populate('scholarship_id', 'name provider amount')
      .sort({ createdAt: -1 })
    res.json(applications)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// PUT /api/admin/scholarships/applications/:id
router.put('/scholarships/applications/:id', ...adminOnly, async (req, res) => {
  try {
    const { status, amount_received } = req.body
    const application = await StudentScholarship.findByIdAndUpdate(
      req.params.id,
      { status, amount_received },
      { new: true }
    )
    if (!application) return res.status(404).json({ message: 'Application not found' })
    await application.populate('student_id', 'full_name usn email')
    await application.populate('scholarship_id', 'name provider amount')
    res.json({ message: 'Application updated', application })
  } catch (err) { res.status(500).json({ message: err.message }) }
})

module.exports = router