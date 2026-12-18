const bcrypt = require('bcryptjs')
const User = require('../models/User')

async function seedAdminIfConfigured() {
  const email = process.env.SEED_ADMIN_EMAIL
  const password = process.env.SEED_ADMIN_PASSWORD
  const name = process.env.SEED_ADMIN_NAME || 'Admin'
  if (!email || !password) return

  const existing = await User.findOne({ role: 'admin', email: email.toLowerCase() })
  if (existing) return

  const hashed = await bcrypt.hash(password, 10)
  await User.create({
    full_name: name,
    email: email.toLowerCase(),
    password: hashed,
    role: 'admin',
    status: 'approved',
  })
  // eslint-disable-next-line no-console
  console.log('Seeded admin:', email)
}

module.exports = { seedAdminIfConfigured }

