const fs = require('fs')
const path = require('path')
const multer = require('multer')

const uploadDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '')
    const safeBase = path.basename(file.originalname || 'document', ext).replace(/[^a-zA-Z0-9_-]/g, '_')
    cb(null, `${Date.now()}_${safeBase}${ext}`)
  },
})

const uploadAnyDoc = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
})

module.exports = { uploadAnyDoc }

