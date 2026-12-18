const express = require('express')
const router = express.Router()

const Event = require('../models/Event')
const { protect, allowRoles } = require('../middleware/auth')
const { badRequest, forbidden, notFound } = require('../utils/http')

// GET /api/events (any logged in)
router.get('/', protect, async (req, res) => {
  try {
    const rows = await Event.find({}).sort({ date: 1 })
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/events/:id/register (student)
router.post('/:id/register', protect, allowRoles('student'), async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id)
    if (!ev) return notFound(res, 'Event not found')
    const sid = String(req.user.id)
    const exists = (ev.registered_students || []).some(x => String(x) === sid)
    if (!exists) ev.registered_students = [...(ev.registered_students || []), sid]
    await ev.save()
    res.json({ message: 'Registered', registered: true })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router

