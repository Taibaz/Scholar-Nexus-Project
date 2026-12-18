const express = require('express')
const router = express.Router()

const Note = require('../models/Note')
const { protect, allowRoles, requireSemester } = require('../middleware/auth')
const { badRequest, forbidden, notFound } = require('../utils/http')
const { generateNoteSummary } = require('../utils/gemini')
const { toObjectId } = require('../utils/facultyId')
const { uploadAnyDoc } = require('../middleware/upload')

// GET /api/notes?semester=&subject=&module=&q=
router.get('/', protect, async (req, res) => {
  try {
    const role = req.user.role
    let semester = req.query.semester ? Number(req.query.semester) : undefined
    const subject = req.query.subject ? String(req.query.subject) : undefined
    const module = req.query.module ? Number(req.query.module) : undefined
    const q = req.query.q ? String(req.query.q).trim() : ''

    if (role === 'student') semester = Number(req.user.semester)
    if (!semester) return badRequest(res, 'Semester is required')

    const query = { semester }
    if (subject) query.subject = subject
    if (!Number.isNaN(module) && module) query.module = module
    if (q) query.title = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }

    const notes = await Note.find(query)
      .populate('faculty_id', 'full_name designation')
      .sort({ createdAt: -1 })

    res.json(notes)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/notes/subjects/:semester
router.get('/subjects/:semester', protect, async (req, res) => {
  try {
    const sem = Number(req.params.semester)
    if (!sem) return badRequest(res, 'Invalid semester')
    if (req.user.role === 'student' && Number(req.user.semester) !== sem)
      return forbidden(res, 'Access denied')

    const subjects = await Note.distinct('subject', { semester: sem })
    res.json(subjects.sort())
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/notes (faculty)
router.post('/', protect, allowRoles('faculty'), uploadAnyDoc.single('file'), async (req, res) => {
  try {
    const body = req.body || {}
    const { semester, subject, module, title, file_url, file_name } = body
    const sem = Number(semester)
    const mod = Number(module)
    const uploadedFileUrl = req.file ? `/uploads/${req.file.filename}` : ''
    const finalFileUrl = file_url || uploadedFileUrl
    const finalFileName = file_name || req.file?.originalname || ''
    if (!sem || !subject || !mod || !title || !finalFileUrl)
      return badRequest(res, 'Missing required fields (semester, subject, module, title, and file URL or uploaded file)')

    let ai_summary = ''
    try {
      ai_summary = await generateNoteSummary(title, subject, mod)
    } catch (e) {
      ai_summary = ''
    }

    const note = await Note.create({
      faculty_id: toObjectId(req.user.id) || req.user.id,
      semester: sem,
      subject: String(subject),
      module: mod,
      title: String(title),
      file_url: String(finalFileUrl),
      file_name: finalFileName ? String(finalFileName) : '',
      ai_summary,
    })

    res.status(201).json({ message: 'Note uploaded', note })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/notes/:id (faculty deletes own)
router.delete('/:id', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const note = await Note.findById(req.params.id)
    if (!note) return notFound(res, 'Note not found')
    if (String(note.faculty_id) !== String(req.user.id)) return forbidden(res, 'Access denied')

    await Note.findByIdAndDelete(req.params.id)
    res.json({ message: 'Note deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// PATCH /api/notes/:id/download
router.patch('/:id/download', protect, async (req, res) => {
  try {
    const note = await Note.findById(req.params.id)
    if (!note) return notFound(res, 'Note not found')

    if (req.user.role === 'student') {
      if (Number(req.user.semester) !== Number(note.semester)) return forbidden(res, 'Access denied')
    }

    note.downloads = (note.downloads || 0) + 1
    await note.save()
    res.json({ downloads: note.downloads })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router

