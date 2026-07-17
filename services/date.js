/** @typedef {import('../types/core').DateInput} DateInput */

/** @param {DateInput} value */
function toDate(value) {
  return value instanceof Date ? value : new Date(value)
}

/** @param {number} value */
function pad(value) {
  return String(value).padStart(2, '0')
}

/** @param {DateInput} value */
function formatLocalDate(value) {
  const date = toDate(value)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** @param {DateInput} value */
function startOfLocalDay(value) {
  const date = toDate(value)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** @param {DateInput} from @param {DateInput} to */
function daysBetween(from, to) {
  const fromDay = startOfLocalDay(from).getTime()
  const toDay = startOfLocalDay(to).getTime()
  return Math.round((toDay - fromDay) / 86400000)
}

/** @param {DateInput} left @param {DateInput} right */
function isSameLocalDate(left, right) {
  return formatLocalDate(left) === formatLocalDate(right)
}

module.exports = { formatLocalDate, startOfLocalDay, daysBetween, isSameLocalDate }
