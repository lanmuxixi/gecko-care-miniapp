const { assert, test } = require('../assert')

module.exports = [
  test('test harness runs exported test cases', () => {
    assert.equal(1 + 1, 2)
  })
]
