const express = require('express')
const router = express.Router()
const { protect, allowRoles } = require('../middleware/auth')
const Scholarship = require('../models/Scholarship')
const StudentScholarship = require('../models/StudentScholarship')

// GET /api/scholarships - All available scholarships
router.get('/', protect, async (req, res) => {
  try {
    const scholarships = await Scholarship.find().sort({ last_date: 1 })
    res.json(scholarships)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// GET /api/scholarships/my - My scholarship applications
router.get('/my', protect, allowRoles('student'), async (req, res) => {
  try {
    const myApplications = await StudentScholarship.find({ student_id: req.user.id })
      .populate('scholarship_id')
      .sort({ createdAt: -1 })
    res.json(myApplications)
  } catch (err) { res.status(500).json({ message: err.message }) }
})

// POST /api/scholarships/:id/apply - Apply for a scholarship
router.post('/:id/apply', protect, allowRoles('student'), async (req, res) => {
  try {
    const scholarship = await Scholarship.findById(req.params.id)
    if (!scholarship) return res.status(404).json({ message: 'Scholarship not found' })

    const application = await StudentScholarship.create({
      student_id: req.user.id,
      scholarship_id: req.params.id,
    })
    await application.populate('scholarship_id')
    res.status(201).json({ message: 'Application submitted successfully', application })
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ message: 'You have already applied for this scholarship' })
    } else {
      res.status(500).json({ message: err.message })
    }
  }
})

module.exports = router
