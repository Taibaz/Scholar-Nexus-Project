const express = require('express')
const router = express.Router()

const Syllabus = require('../models/Syllabus')
const { protect, allowRoles } = require('../middleware/auth')
const { badRequest, forbidden, notFound } = require('../utils/http')
const { uploadAnyDoc } = require('../middleware/upload')
const { toObjectId } = require('../utils/facultyId')

// GET /api/syllabus?semester=&subject=
router.get('/', protect, async (req, res) => {
  try {
    const role = req.user.role
    let semester = req.query.semester ? Number(req.query.semester) : undefined
    const subject = req.query.subject ? String(req.query.subject) : undefined

    if (role === 'student') semester = Number(req.user.semester)
    if (!semester) return badRequest(res, 'Semester is required')

    const query = { semester }
    if (subject) query.subject = subject

    const items = await Syllabus.find(query)
      .populate('faculty_id', 'full_name designation')
      .sort({ createdAt: -1 })
    res.json(items)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/syllabus (faculty)
router.post('/', protect, allowRoles('faculty'), uploadAnyDoc.single('file'), async (req, res) => {
  try {
    const body = req.body || {}
    const { semester, subject, academic_year, file_url, file_name } = body
    const sem = Number(semester)
    const uploadedFileUrl = req.file ? `/uploads/${req.file.filename}` : ''
    const finalFileUrl = file_url || uploadedFileUrl
    const finalFileName = file_name || req.file?.originalname || ''
    if (!sem || !subject || !academic_year || !finalFileUrl)
      return badRequest(res, 'Missing required fields (semester, subject, academic year, and file URL or uploaded file)')

    const item = await Syllabus.create({
      faculty_id: toObjectId(req.user.id) || req.user.id,
      semester: sem,
      subject: String(subject),
      academic_year: String(academic_year),
      file_url: String(finalFileUrl),
      file_name: finalFileName ? String(finalFileName) : '',
    })

    res.status(201).json({ message: 'Syllabus uploaded', syllabus: item })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/syllabus/:id (faculty deletes own)
router.delete('/:id', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const item = await Syllabus.findById(req.params.id)
    if (!item) return notFound(res, 'Syllabus not found')
    if (String(item.faculty_id) !== String(req.user.id)) return forbidden(res, 'Access denied')
    await Syllabus.findByIdAndDelete(req.params.id)
    res.json({ message: 'Syllabus deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router

