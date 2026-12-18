const express = require('express')
const router = express.Router()

const Announcement = require('../models/Announcement')
const { protect } = require('../middleware/auth')
const { badRequest } = require('../utils/http')

// GET /api/announcements (student gets semester-targeted + all)
router.get('/', protect, async (req, res) => {
  try {
    const role = req.user.role
    let query = {}
    if (role === 'student') {
      const sem = Number(req.user.semester)
      query = { $or: [{ target_semester: { $exists: false } }, { target_semester: null }, { target_semester: sem }] }
    }
    const rows = await Announcement.find(query).sort({ createdAt: -1 }).limit(50)
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router

