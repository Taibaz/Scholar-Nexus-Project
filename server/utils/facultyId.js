const mongoose = require('mongoose')

function toObjectId(id) {
  if (!id) return null
  try {
    return new mongoose.Types.ObjectId(String(id))
  } catch {
    return null
  }
}

module.exports = { toObjectId }
