/** @param {string} prefix @param {Date} [now] */
function createId(prefix, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:.TZ]/g, '')
  const random = Math.random().toString(36).slice(2, 8).padEnd(6, '0')
  return `${prefix}_${stamp}_${random}`
}

module.exports = { createId }
