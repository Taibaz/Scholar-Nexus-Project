const express  = require('express')
const router   = express.Router()
const bcrypt   = require('bcryptjs')
const jwt      = require('jsonwebtoken')
const User     = require('../models/User')
const { validateUSN, getSemesterFromUSN, validatePassword } = require('../utils/validators')

// ── STUDENT REGISTER ──────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { full_name, email, password, usn, phone, semester } = req.body
    if (!full_name || !email || !password || !usn)
      return res.status(400).json({ message: 'Missing required fields' })

    // USN validation
    if (!validateUSN(usn))
      return res.status(400).json({ message: 'Invalid USN format. Must be like SG23BCA160' })

    // Password validation
    const pwdCheck = validatePassword(password, usn)
    if (!pwdCheck.valid)
      return res.status(400).json({ message: pwdCheck.errors[0], errors: pwdCheck.errors })

    // Check duplicates
    const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { usn: usn.toUpperCase() }] })
    if (exists) {
      if (exists.email === email.toLowerCase())
        return res.status(400).json({ message: 'Email already registered' })
      return res.status(400).json({ message: 'USN already registered' })
    }

    const hashed  = await bcrypt.hash(password, 10)
    const suggestedSem = getSemesterFromUSN(usn)

    await User.create({
      full_name,
      email,
      password: hashed,
      usn: usn.toUpperCase(),
      phone,
      semester: semester || suggestedSem,
      role: 'student',
      status: 'pending'   // ← must be approved by admin
    })

    res.status(201).json({
      message: 'Registration successful! Your account is pending admin approval. You will be notified once approved.',
      status: 'pending'
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ── LOGIN — ALL ROLES ─────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body

    // Find by email OR usn OR fac_code
    const user = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { usn: email.toUpperCase() },
        { fac_code: email }
      ]
    })

    if (!user)
      return res.status(400).json({ message: 'Invalid credentials' })

    // Role check
    if (user.role !== role)
      return res.status(403).json({ message: `No ${role} account found with these credentials` })

    // Student approval check
    if (user.role === 'student') {
      if (user.status === 'pending')
        return res.status(403).json({ message: 'Your account is pending admin approval. Please wait.' })
      if (user.status === 'rejected')
        return res.status(403).json({ message: 'Your registration was rejected. Contact admin.' })
    }

    // Password check
    const match = await bcrypt.compare(password, user.password)
    if (!match)
      return res.status(400).json({ message: 'Invalid credentials' })

    // Generate token
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        name: user.full_name,
        semester: user.semester,
        usn: user.usn,
        subjects: user.subjects || [],
        semesters: user.semesters || [],
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.json({
      token,
      role:     user.role,
      name:     user.full_name,
      semester: user.semester,
      usn:      user.usn,
      id:       user._id,
      subjects: user.subjects || [],
      semesters: user.semesters || [],
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ── VALIDATE USN (for frontend live check) ────
router.post('/validate-usn', async (req, res) => {
  const { usn } = req.body
  if (!usn) return res.json({ valid: false, message: 'USN is required' })
  if (!validateUSN(usn))
    return res.json({ valid: false, message: 'Invalid USN format. Must be like SG23BCA160' })
  const exists = await User.findOne({ usn: usn.toUpperCase() })
  if (exists)
    return res.json({ valid: false, message: 'USN already registered' })
  const semester = getSemesterFromUSN(usn)
  res.json({ valid: true, message: 'USN is valid!', suggestedSemester: semester })
})

module.exports = router


