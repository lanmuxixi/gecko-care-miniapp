const { assert, test } = require('../assert')
const { createId } = require('../../services/id')

module.exports = [
  test('createId includes prefix and timestamp', () => {
    const id = createId('pet', new Date('2026-07-17T01:02:03.004Z'))
    assert.match(id, /^pet_20260717010203004_[a-z0-9]{6}$/)
  })
]
