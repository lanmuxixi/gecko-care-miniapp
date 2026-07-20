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
  test('knowledge detail adapts a structured snippet route and retains the legacy card route', () => {
    global.wx = createWxMemory()
    const snippetPage = loadPage()

    snippetPage.onLoad({ snippetId: 'arrival-first-week-calm' })

    assert.deepEqual(snippetPage.data.card, {
      id: 'arrival-first-week-calm',
      title: '刚到家前几天怎么减少打扰',
      summary: '刚到家先让环境稳定下来，减少上手和频繁打扰。',
      why: '环境变化会让守宫需要适应时间，稳定的温度、躲避和安静环境能帮助它慢慢进入节奏。',
      howTo: '确认温区、冷区、躲避和饮水后，前几天以观察为主，记录食欲、精神状态和排便，不急着频繁互动。',
      whenToWatch: '如果同时出现持续拒食、明显精神差、快速消瘦或其他异常，要比单纯躲藏更重视。'
    })
    assert.deepEqual(snippetPage.data.references.map((source) => source.id), [
      'reptifiles-leopard-gecko-care',
      'vca-leopard-gecko-care'
    ])

    const cardPage = loadPage()
    cardPage.onLoad({ id: 'feeding-basics' })
    assert.equal(cardPage.data.card.id, 'feeding-basics')
  })
]
