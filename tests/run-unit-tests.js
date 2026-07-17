const fs = require('node:fs')
const path = require('node:path')

const requestedFiles = process.argv.slice(2)
const rootDir = path.resolve(__dirname)

function collectTestFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      return collectTestFiles(fullPath)
    }
    return entry.name.endsWith('.test.js') ? [fullPath] : []
  })
}

function resolveRequestedFile(filePath) {
  return path.resolve(process.cwd(), filePath)
}

async function run() {
  const files = requestedFiles.length > 0
    ? requestedFiles.map(resolveRequestedFile)
    : collectTestFiles(rootDir)

  let passed = 0
  let failed = 0

  for (const file of files) {
    const testCases = require(file)
    for (const testCase of testCases) {
      try {
        await testCase.fn()
        passed += 1
        console.log(`PASS ${path.relative(process.cwd(), file)} - ${testCase.name}`)
      } catch (error) {
        failed += 1
        console.error(`FAIL ${path.relative(process.cwd(), file)} - ${testCase.name}`)
        console.error(error.stack || error.message)
      }
    }
  }

  console.log(`\n${passed} passed, ${failed} failed`)
  if (failed > 0) {
    process.exitCode = 1
  }
}

run()
