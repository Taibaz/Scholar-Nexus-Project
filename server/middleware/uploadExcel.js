const multer = require('multer')

const uploadExcel = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /\.(xlsx|xls|csv)$/i.test(file.originalname)
    cb(ok ? null : new Error('Only .xlsx, .xls, or .csv files allowed'), ok)
  },
})

module.exports = { uploadExcel }
