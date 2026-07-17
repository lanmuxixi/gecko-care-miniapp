function toDate(value) {
  return value instanceof Date ? value : new Date(value)
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function formatLocalDate(value) {
  const date = toDate(value)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function startOfLocalDay(value) {
  const date = toDate(value)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function daysBetween(from, to) {
  const fromDay = startOfLocalDay(from).getTime()
  const toDay = startOfLocalDay(to).getTime()
  return Math.round((toDay - fromDay) / 86400000)
}

function isSameLocalDate(left, right) {
  return formatLocalDate(left) === formatLocalDate(right)
}

module.exports = { formatLocalDate, startOfLocalDay, daysBetween, isSameLocalDate }
