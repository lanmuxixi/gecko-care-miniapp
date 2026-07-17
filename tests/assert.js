const assert = require('node:assert/strict')

function test(name, fn) {
  return { name, fn }
}

module.exports = { assert, test }
