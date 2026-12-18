const express = require('express')
const router = express.Router()
const mongoose = require('mongoose')
const User = require('../models/User')
const Note = require('../models/Note')
const PYQ = require('../models/PYQ')
const Syllabus = require('../models/Syllabus')
const Announcement = require('../models/Announcement')
const Subject = require('../models/Subject')
const { protect, allowRoles } = require('../middleware/auth')
const { badRequest, notFound } = require('../utils/http')
const { toObjectId } = require('../utils/facultyId')
const { uploadAnyDoc } = require('../middleware/upload')

const facultyOnly = [protect, allowRoles('faculty')]

function fid(req) {
  return toObjectId(req.user.id)
}

// ── Portal routes (must be BEFORE /:id) ───────

router.get('/dashboard-stats', ...facultyOnly, async (req, res) => {
  try {
    const facultyId = fid(req)
    const me = await User.findById(facultyId).select('subjects semesters profile_complete')
    const semesters = me?.semesters?.length ? me.semesters : [1, 2, 3, 4, 5, 6]

    const [notes, pyq, syllabus, announcements, students] = await Promise.all([
      Note.countDocuments({ faculty_id: facultyId }),
      PYQ.countDocuments({ faculty_id: facultyId }),
      Syllabus.countDocuments({ faculty_id: facultyId }),
      Announcement.countDocuments({ posted_by: facultyId }),
      User.countDocuments({ role: 'student', status: 'approved', semester: { $in: semesters } }),
    ])

    res.json({
      uploads: { notes, pyq, syllabus },
      announcements,
      students,
      profile_complete: Boolean(me?.profile_complete || (me?.subjects?.length && me?.semesters?.length)),
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/assigned-subjects', ...facultyOnly, async (req, res) => {
  try {
    const facultyId = fid(req)
    const me = await User.findById(facultyId).select('subjects semesters')
    const fromDb = await Subject.find({ faculty_id: facultyId }).select('subject_name semester')
    const subjects = [...new Set([...(me?.subjects || []), ...fromDb.map(s => s.subject_name)])].filter(Boolean).sort()
    const semesters = me?.semesters?.length
      ? [...me.semesters].sort((a, b) => a - b)
      : [...new Set(fromDb.map(s => s.semester))].filter(Boolean).sort((a, b) => a - b)
    res.json({ subjects, semesters: semesters.length ? semesters : [1, 2, 3, 4, 5, 6] })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET my announcements (must be before /:id)
router.get('/announcements', ...facultyOnly, async (req, res) => {
  try {
    const facultyId = fid(req)
    const rows = await Announcement.find({
      $or: [{ posted_by: facultyId }, { posted_by: req.user.id }],
    }).sort({ createdAt: -1 }).limit(50)
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/announcements', ...facultyOnly, async (req, res) => {
  try {
    const { title, body, target_semester } = req.body
    if (!title || !body) return badRequest(res, 'Title and body are required')
    const ann = await Announcement.create({
      title: String(title),
      body: String(body),
      posted_by: fid(req),
      posted_by_role: 'faculty',
      posted_by_name: req.user.name,
      target_semester: target_semester ? Number(target_semester) : undefined,
    })
    res.status(201).json({ message: 'Announcement posted', announcement: ann })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.delete('/announcements/:id', ...facultyOnly, async (req, res) => {
  try {
    const deleted = await Announcement.findOneAndDelete({
      _id: req.params.id,
      posted_by: fid(req),
    })
    if (!deleted) return notFound(res, 'Announcement not found')
    res.json({ message: 'Deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET my uploads
router.get('/uploads/:type', ...facultyOnly, async (req, res) => {
  try {
    const type = String(req.params.type)
    const Model = { notes: Note, pyq: PYQ, syllabus: Syllabus }[type]
    if (!Model) return badRequest(res, 'Invalid type. Use notes, pyq, or syllabus')
    const facultyId = fid(req)
    const rows = await Model.find({
      $or: [{ faculty_id: facultyId }, { faculty_id: req.user.id }],
    }).sort({ createdAt: -1 })
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ── Directory & profile ───────────────────────

router.get('/', protect, async (req, res) => {
  try {
    const faculty = await User.find({ role: 'faculty', status: 'approved' })
      .select('-password')
      .sort({ designation: 1, full_name: 1 })
    res.json(faculty)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/my-profile', ...facultyOnly, async (req, res) => {
  try {
    const me = await User.findById(fid(req)).select('-password')
    if (!me) return notFound(res, 'Faculty not found')
    res.json(me)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.put('/profile', ...facultyOnly, async (req, res) => {
  try {
    const allowed = [
      'subjects', 'semesters', 'academic_years',
      'bio', 'photo_url', 'graduation', 'experience', 'cabin',
      'specialization', 'show_phone', 'publications',
    ]
    const update = {}
    for (const key of allowed) {
      if (typeof req.body[key] !== 'undefined') update[key] = req.body[key]
    }
    if (typeof update.subjects !== 'undefined' && !Array.isArray(update.subjects))
      update.subjects = String(update.subjects).split(',').map(s => s.trim()).filter(Boolean)
    if (typeof update.semesters !== 'undefined' && !Array.isArray(update.semesters))
      update.semesters = String(update.semesters).split(',').map(s => Number(s.trim())).filter(n => !Number.isNaN(n) && n > 0)
    if (typeof update.academic_years !== 'undefined' && !Array.isArray(update.academic_years))
      update.academic_years = String(update.academic_years).split(',').map(s => s.trim()).filter(Boolean)

    const next = await User.findByIdAndUpdate(fid(req), update, { new: true }).select('-password')
    if (!next) return notFound(res, 'Faculty not found')

    const profile_complete = Boolean(
      (next.bio && next.bio.trim()) &&
      (next.subjects && next.subjects.length) &&
      (next.semesters && next.semesters.length)
    )
    if (next.profile_complete !== profile_complete) {
      next.profile_complete = profile_complete
      await next.save()
    }

    res.json({ message: 'Profile updated', faculty: next })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/profile-photo', ...facultyOnly, uploadAnyDoc.single('photo'), async (req, res) => {
  try {
    if (!req.file) return badRequest(res, 'No photo file uploaded')
    
    const photoUrl = `/uploads/${req.file.filename}`
    const next = await User.findByIdAndUpdate(
      fid(req),
      { photo_url: photoUrl },
      { new: true }
    ).select('-password')
    
    if (!next) return notFound(res, 'Faculty not found')
    
    res.json({ message: 'Profile photo uploaded', photo_url: photoUrl, faculty: next })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/students/:semester', ...facultyOnly, async (req, res) => {
  try {
    const sem = Number(req.params.semester)
    if (!sem) return badRequest(res, 'Invalid semester')
    const students = await User.find({ role: 'student', status: 'approved', semester: sem })
      .select('full_name usn email phone semester status createdAt')
      .sort({ usn: 1 })
    res.json(students)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// Single faculty — only valid ObjectId (prevents catching "announcements")
router.get('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id))
      return res.status(404).json({ message: 'Not found' })
    const faculty = await User.findById(req.params.id).select('-password')
    if (!faculty || faculty.role !== 'faculty')
      return res.status(404).json({ message: 'Faculty not found' })
    res.json(faculty)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router
