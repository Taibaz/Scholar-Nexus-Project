const express = require('express')
const router = express.Router()

const PYQ = require('../models/PYQ')
const PYQAnalysis = require('../models/PYQAnalysis')
const { protect, allowRoles } = require('../middleware/auth')
const { badRequest, forbidden, notFound } = require('../utils/http')
const { uploadAnyDoc } = require('../middleware/upload')
const { toObjectId } = require('../utils/facultyId')

// GET /api/pyq?semester=&subject=&year=&exam_type=
router.get('/', protect, async (req, res) => {
  try {
    console.log('GET /api/pyq called with:', req.query)
    const role = req.user.role
    let semester = req.query.semester ? Number(req.query.semester) : undefined
    const subject = req.query.subject ? String(req.query.subject) : undefined
    const year = req.query.year ? String(req.query.year) : undefined
    const exam_type = req.query.exam_type ? String(req.query.exam_type) : undefined

    console.log('User role:', role, 'user.semester:', req.user.semester)
    if (role === 'student') semester = Number(req.user.semester)
    if (!semester) return badRequest(res, 'Semester is required')

    const query = { semester }
    if (subject) query.subject = subject
    if (year) query.year = year
    if (exam_type) query.exam_type = exam_type
    console.log('Querying PYQ with:', query)

    const items = await PYQ.find(query)
      .populate('faculty_id', 'full_name designation')
      .sort({ createdAt: -1 })
    console.log('Found PYQ items:', items.length, items)
    res.json(items)
  } catch (err) {
    console.error('GET /api/pyq error:', err)
    res.status(500).json({ message: err.message })
  }
})

// POST /api/pyq (faculty)
router.post('/', protect, allowRoles('faculty'), uploadAnyDoc.single('file'), async (req, res) => {
  try {
    const body = req.body || {}
    const { semester, subject, year, exam_type, title, file_url, file_name } = body
    const sem = Number(semester)
    const uploadedFileUrl = req.file ? `/uploads/${req.file.filename}` : ''
    const finalFileUrl = file_url || uploadedFileUrl
    const finalFileName = file_name || req.file?.originalname || ''
    if (!sem || !subject || !year || !title || !finalFileUrl)
      return badRequest(res, 'Missing required fields (semester, subject, year, title, and file URL or uploaded file)')

    const item = await PYQ.create({
      faculty_id: toObjectId(req.user.id) || req.user.id,
      semester: sem,
      subject: String(subject),
      year: String(year),
      exam_type: exam_type ? String(exam_type) : 'External',
      title: String(title),
      file_url: String(finalFileUrl),
      file_name: finalFileName ? String(finalFileName) : '',
    })

    // Invalidate cached analysis for this subject & semester
    await PYQAnalysis.deleteOne({ semester: sem, subject })

    res.status(201).json({ message: 'PYQ uploaded', pyq: item })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/pyq/:id (faculty deletes own)
router.delete('/:id', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const item = await PYQ.findById(req.params.id)
    if (!item) return notFound(res, 'PYQ not found')
    if (String(item.faculty_id) !== String(req.user.id)) return forbidden(res, 'Access denied')
    
    const { semester, subject } = item
    await PYQ.findByIdAndDelete(req.params.id)
    
    // Invalidate cached analysis for this subject & semester
    await PYQAnalysis.deleteOne({ semester, subject })

    res.json({ message: 'PYQ deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router

