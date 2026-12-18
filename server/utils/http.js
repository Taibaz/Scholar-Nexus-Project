function badRequest(res, message, extra = {}) {
  return res.status(400).json({ message, ...extra })
}

function forbidden(res, message) {
  return res.status(403).json({ message })
}

function notFound(res, message) {
  return res.status(404).json({ message })
}

module.exports = { badRequest, forbidden, notFound }

