const { assert, test } = require('../assert')

function loadPage() {
  let definition
  global.Page = (pageDefinition) => {
    definition = pageDefinition
  }
  delete require.cache[require.resolve('../../pages/knowledge/detail.js')]
  require('../../pages/knowledge/detail.js')
  return {
    ...definition,
    data: { ...definition.data },
    setData(values) {
      this.data = { ...this.data, ...values }
    }
  }
}

function createWxMemory() {
  return {
    showToast() {},
    navigateBack() {}
  }
}

module.exports = [
  test('knowledge detail loads a structured snippet route and retains the legacy card route', () => {
    global.wx = createWxMemory()
    const snippetPage = loadPage()

    snippetPage.onLoad({ snippetId: 'arrival-first-week-calm' })

    assert.equal(snippetPage.data.topic.id, 'arrival-adjustment')
    assert.equal(snippetPage.data.selectedSnippetId, 'arrival-first-week-calm')
    assert.equal(snippetPage.data.snippets[0].id, 'arrival-first-week-calm')
    assert.deepEqual(snippetPage.data.references.map((source) => source.id), [
      'reptifiles-leopard-gecko-care',
      'vca-leopard-gecko-care'
    ])

    const cardPage = loadPage()
    cardPage.onLoad({ id: 'feeding-basics' })
    assert.equal(cardPage.data.topic.id, 'feeding-rhythm')
    assert.ok(cardPage.data.snippets.some((snippet) => snippet.id === 'feeding-age-rhythm'))
  })
]
