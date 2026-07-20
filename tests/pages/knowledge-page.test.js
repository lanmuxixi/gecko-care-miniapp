const { assert, test } = require('../assert')

function loadPage(pagePath) {
  delete require.cache[require.resolve(pagePath)]
  let pageConfig
  global.Page = (config) => {
    pageConfig = {
      data: config.data || {},
      setData(update) {
        this.data = { ...this.data, ...update }
      },
      ...config
    }
  }
  global.wx = {
    navigateToCalls: [],
    navigateBackCalls: 0,
    toastCalls: [],
    navigateTo(input) {
      this.navigateToCalls.push(input)
    },
    navigateBack() {
      this.navigateBackCalls += 1
    },
    showToast(input) {
      this.toastCalls.push(input)
    }
  }
  require(pagePath)
  return pageConfig
}

module.exports = [
  test('knowledge index starts with beginner topics and all topics', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    assert.equal(page.data.beginnerTopics[0].id, 'arrival-adjustment')
    assert.ok(page.data.topics.some((topic) => topic.id === 'humidity-temperature'))
  }),
  test('knowledge index filters by category', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.chooseCategory({ currentTarget: { dataset: { value: 'feeding' } } })
    assert.equal(page.data.activeCategory, 'feeding')
    assert.ok(page.data.topics.every((topic) => topic.category === 'feeding'))
  }),
  test('knowledge index searches snippets', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.onSearchInput({ detail: { value: '温区' } })
    assert.equal(page.data.searchQuery, '温区')
    assert.ok(page.data.hasSearchResults)
    assert.equal(page.data.searchResults[0].snippet.id, 'temperature-gradient-recording')
  }),
  test('knowledge index treats whitespace-only search as empty', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.onSearchInput({ detail: { value: '   ' } })
    assert.equal(page.data.searchQuery, '')
    assert.equal(page.data.hasSearchResults, false)
    assert.deepEqual(page.data.searchResults, [])
  }),
  test('knowledge index opens topic detail', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.openTopic({ currentTarget: { dataset: { topicId: 'arrival-adjustment' } } })
    assert.equal(global.wx.navigateToCalls[0].url, '/pages/knowledge/detail?topicId=arrival-adjustment')
  }),
  test('knowledge index opens snippet detail from search result', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.openSnippet({ currentTarget: { dataset: { snippetId: 'temperature-gradient-recording' } } })
    assert.equal(global.wx.navigateToCalls[0].url, '/pages/knowledge/detail?snippetId=temperature-gradient-recording')
  }),
  test('knowledge detail loads topic by snippet id', () => {
    const page = loadPage('../../pages/knowledge/detail.js')
    page.onLoad({ snippetId: 'temperature-gradient-recording' })
    assert.equal(page.data.topic.id, 'humidity-temperature')
    assert.equal(page.data.selectedSnippetId, 'temperature-gradient-recording')
    assert.equal(page.data.snippets[0].id, 'temperature-gradient-recording')
    assert.ok(page.data.references.length > 0)
  }),
  test('knowledge detail accepts old card id through compatibility map', () => {
    const page = loadPage('../../pages/knowledge/detail.js')
    page.onLoad({ id: 'feeding-basics' })
    assert.equal(page.data.topic.id, 'feeding-rhythm')
    assert.ok(page.data.snippets.some((snippet) => snippet.id === 'feeding-age-rhythm'))
  })
]
