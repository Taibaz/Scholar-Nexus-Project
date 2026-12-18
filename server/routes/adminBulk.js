const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const User = require('../models/User')
const Subject = require('../models/Subject')
const { protect, allowRoles } = require('../middleware/auth')
const { uploadExcel } = require('../middleware/uploadExcel')
const { parseUploadBuffer, toCsv } = require('../utils/excelImport')
const { validateUSN, validatePassword } = require('../utils/validators')

const adminOnly = [protect, allowRoles('admin')]

function pick(row, ...keys) {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== '') return String(row[k]).trim()
  }
  return ''
}

// ── Templates ─────────────────────────────────
router.get('/students/template', ...adminOnly, (req, res) => {
  const csv = toCsv(
    ['full_name', 'email', 'usn', 'phone', 'password'],
    ['Rahul Kumar', 'rahul@sbu.edu', 'SG23BCA160', '9876543210', 'Sbu@Pass123']
  )
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename=students_upload_template.csv')
  res.send(csv)
})

router.get('/faculty/template', ...adminOnly, (req, res) => {
  const csv = toCsv(
    ['full_name', 'email', 'fac_code', 'designation', 'phone', 'password'],
    ['Dr. Priya Sharma', 'priya@sbu.edu', 'FAC001', 'Assistant Professor', '9876501234', 'Faculty@123']
  )
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename=faculty_upload_template.csv')
  res.send(csv)
})

router.get('/subjects/template', ...adminOnly, (req, res) => {
  const csv = toCsv(
    ['subject_name', 'subject_code', 'semester', 'credits', 'type', 'academic_year', 'faculty_email'],
    ['Database Management', 'BCA301', '3', '4', 'Theory', '2025-26', 'priya@sbu.edu']
  )
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename=subjects_upload_template.csv')
  res.send(csv)
})

// ── Bulk students (semester in query) ─────────
router.post('/students/bulk', ...adminOnly, uploadExcel.single('file'), async (req, res) => {
  try {
    const semester = Number(req.body.semester || req.query.semester)
    if (!semester || semester < 1 || semester > 6)
      return res.status(400).json({ message: 'Valid semester (1-6) is required' })
    if (!req.file) return res.status(400).json({ message: 'Excel/CSV file is required' })

    const rows = parseUploadBuffer(req.file.buffer)
    const results = { created: 0, skipped: 0, errors: [] }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const full_name = pick(row, 'full_name', 'name')
      const email = pick(row, 'email')
      const usn = pick(row, 'usn').toUpperCase()
      const phone = pick(row, 'phone')
      const password = pick(row, 'password') || `Sbu@${usn.slice(-4) || '2025'}`

      if (!full_name || !email || !usn) {
        results.errors.push({ row: i + 2, message: 'Missing full_name, email, or usn' })
        results.skipped++
        continue
      }
      if (!validateUSN(usn)) {
        results.errors.push({ row: i + 2, message: `Invalid USN: ${usn}` })
        results.skipped++
        continue
      }
      const pwdCheck = validatePassword(password, usn)
      if (!pwdCheck.valid) {
        results.errors.push({ row: i + 2, message: pwdCheck.errors.join('; ') })
        results.skipped++
        continue
      }

      const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { usn }] })
      if (exists) {
        results.errors.push({ row: i + 2, message: 'Email or USN already exists' })
        results.skipped++
        continue
      }

      const hashed = await bcrypt.hash(password, 10)
      await User.create({
        full_name,
        email: email.toLowerCase(),
        usn,
        phone,
        password: hashed,
        role: 'student',
        semester,
        status: 'approved',
      })
      results.created++
    }

    res.json({
      message: `Bulk upload done: ${results.created} added, ${results.skipped} skipped`,
      ...results,
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ── Bulk faculty ──────────────────────────────
router.post('/faculty/bulk', ...adminOnly, uploadExcel.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Excel/CSV file is required' })

    const rows = parseUploadBuffer(req.file.buffer)
    const results = { created: 0, skipped: 0, errors: [] }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const full_name = pick(row, 'full_name', 'name')
      const email = pick(row, 'email')
      const fac_code = pick(row, 'fac_code', 'faculty_code')
      const designation = pick(row, 'designation') || 'Assistant Professor'
      const phone = pick(row, 'phone')
      const password = pick(row, 'password')

      if (!full_name || !email || !fac_code || !password) {
        results.errors.push({ row: i + 2, message: 'Missing required fields (incl. password)' })
        results.skipped++
        continue
      }
      if (password.length < 8) {
        results.errors.push({ row: i + 2, message: 'Password must be at least 8 characters' })
        results.skipped++
        continue
      }

      const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { fac_code }] })
      if (exists) {
        results.errors.push({ row: i + 2, message: 'Email or faculty code already exists' })
        results.skipped++
        continue
      }

      const hashed = await bcrypt.hash(password, 10)
      await User.create({
        full_name,
        email: email.toLowerCase(),
        fac_code,
        designation,
        phone,
        password: hashed,
        role: 'faculty',
        status: 'approved',
      })
      results.created++
    }

    res.json({
      message: `Bulk upload done: ${results.created} added, ${results.skipped} skipped`,
      ...results,
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ── Bulk subjects ─────────────────────────────
router.post('/subjects/bulk', ...adminOnly, uploadExcel.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Excel/CSV file is required' })

    const rows = parseUploadBuffer(req.file.buffer)
    const results = { created: 0, skipped: 0, errors: [] }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const subject_name = pick(row, 'subject_name', 'name')
      const subject_code = pick(row, 'subject_code', 'code')
      const semester = Number(row.semester)
      const credits = Number(row.credits) || 4
      const type = pick(row, 'type') || 'Theory'
      const academic_year = pick(row, 'academic_year') || '2025-26'
      const faculty_email = pick(row, 'faculty_email', 'faculty')

      if (!subject_name || !subject_code || !semester) {
        results.errors.push({ row: i + 2, message: 'Missing subject_name, subject_code, or semester' })
        results.skipped++
        continue
      }

      let faculty_id
      if (faculty_email) {
        const fac = await User.findOne({ email: faculty_email.toLowerCase(), role: 'faculty' })
        if (fac) faculty_id = fac._id
      }

      const dup = await Subject.findOne({ subject_code })
      if (dup) {
        results.errors.push({ row: i + 2, message: `Subject code ${subject_code} already exists` })
        results.skipped++
        continue
      }

      await Subject.create({
        subject_name,
        subject_code,
        semester,
        credits,
        type: ['Theory', 'Lab'].includes(type) ? type : 'Theory',
        academic_year,
        faculty_id,
      })
      results.created++
    }

    res.json({
      message: `Bulk upload done: ${results.created} added, ${results.skipped} skipped`,
      ...results,
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router
