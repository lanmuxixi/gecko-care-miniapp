const { assert, test } = require('../assert')
const { formatLocalDate, startOfLocalDay, daysBetween, isSameLocalDate } = require('../../services/date')

module.exports = [
  test('formatLocalDate returns yyyy-mm-dd', () => {
    assert.equal(formatLocalDate(new Date('2026-07-17T09:30:00+08:00')), '2026-07-17')
  }),
  test('startOfLocalDay keeps the local calendar date', () => {
    assert.equal(formatLocalDate(startOfLocalDay(new Date('2026-07-17T23:30:00+08:00'))), '2026-07-17')
  }),
  test('daysBetween counts calendar day distance', () => {
    assert.equal(daysBetween('2026-07-14', '2026-07-17'), 3)
  }),
  test('isSameLocalDate compares only local date', () => {
    assert.equal(isSameLocalDate('2026-07-17T08:00:00+08:00', '2026-07-17T21:00:00+08:00'), true)
  })
]
