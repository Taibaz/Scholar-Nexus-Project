// USN Validation — SG23BCA160 format
const validateUSN = (usn) => {
  const regex = /^SG\d{2}BCA\d{3}$/i
  return regex.test(usn)
}

// Extract year from USN — SG23BCA160 → 2023
const getYearFromUSN = (usn) => {
  const year = parseInt(usn.substring(2, 4))
  return 2000 + year
}

// Extract semester suggestion from USN year
const getSemesterFromUSN = (usn) => {
  const admissionYear = getYearFromUSN(usn)
  const currentYear   = new Date().getFullYear()
  const currentMonth  = new Date().getMonth() + 1
  let yearsCompleted  = currentYear - admissionYear
  if (currentMonth < 6) yearsCompleted -= 0.5
  const sem = Math.min(Math.max(Math.round(yearsCompleted * 2) + 1, 1), 6)
  return sem
}

// Password Strength Validation
const validatePassword = (password, usn = '') => {
  const errors = []

  if (password.length < 8)
    errors.push('At least 8 characters required')
  if (!/[A-Z]/.test(password))
    errors.push('At least 1 uppercase letter required')
  if (!/[a-z]/.test(password))
    errors.push('At least 1 lowercase letter required')
  if (!/[0-9]/.test(password))
    errors.push('At least 1 number required')
  if (!/[@#$!%^&*]/.test(password))
    errors.push('At least 1 special character (@#$!%^&*) required')
  if (usn && password.toUpperCase().includes(usn.toUpperCase()))
    errors.push('Password cannot contain your USN')

  const common = ['password123', '12345678', 'qwerty123', 'abc@1234']
  if (common.includes(password.toLowerCase()))
    errors.push('Password is too common — choose a stronger one')

  return { valid: errors.length === 0, errors }
}

module.exports = { validateUSN, getYearFromUSN, getSemesterFromUSN, validatePassword }