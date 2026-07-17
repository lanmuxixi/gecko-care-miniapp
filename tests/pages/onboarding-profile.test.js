const { assert, test } = require('../assert')

function loadPage(pagePath) {
  let definition
  global.Page = (pageDefinition) => {
    definition = pageDefinition
  }
  delete require.cache[require.resolve(pagePath)]
  require(pagePath)
  return {
    ...definition,
    data: { ...definition.data },
    setData(values) {
      this.data = { ...this.data, ...values }
    }
  }
}

function createWxMemory() {
  const store = new Map()
  return {
    getStorageSync(key) {
      return store.get(key)
    },
    setStorageSync(key, value) {
      store.set(key, value)
    },
    removeStorageSync(key) {
      store.delete(key)
    },
    clearStorageSync() {
      store.clear()
    },
    showToast() {},
    switchTab() {},
    navigateTo() {},
    navigateBack() {},
    redirectTo() {}
  }
}

module.exports = [
  test('onboarding saves a profile and default rule with stable IDs', () => {
    global.wx = createWxMemory()
    const page = loadPage('../../pages/onboarding/index.js')
    const switchedTo = []
    global.wx.switchTab = ({ url }) => switchedTo.push(url)

    page.onLifeStageChange({ detail: { value: '1' } })
    page.onSexChange({ detail: { value: '2' } })
    page.onSubmit({
      detail: {
        value: {
          name: ' 阿豹 ',
          arrivalDate: '2026-07-17',
          initialWeight: '42.5'
        }
      }
    })

    const profile = global.wx.getStorageSync('gecko.petProfile')
    const rules = global.wx.getStorageSync('gecko.careRules')
    assert.equal(profile.name, '阿豹')
    assert.equal(profile.lifeStage, 'adult')
    assert.equal(profile.sex, 'female')
    assert.equal(profile.initialWeight, 42.5)
    assert.equal(profile.id.startsWith('pet_'), true)
    assert.equal(rules[0].petId, profile.id)
    assert.equal(rules[0].id.startsWith('rule_'), true)
    assert.equal(rules[0].feedingIntervalDays, 5)
    assert.deepEqual(switchedTo, ['/pages/home/index'])
  }),
  test('profile loads saved profile, rule, and local storage summary', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', {
      id: 'pet_1',
      name: '阿豹',
      lifeStage: 'juvenile',
      sex: 'male',
      arrivalDate: '',
      initialWeight: null
    })
    global.wx.setStorageSync('gecko.careRules', [{ id: 'rule_1', petId: 'pet_1', feedingIntervalDays: 1, weightCheckIntervalDays: 14 }])
    global.wx.setStorageSync('gecko.careRecords', [{ id: 'record_1' }])
    const page = loadPage('../../pages/profile/index.js')

    page.onShow()

    assert.equal(page.data.profile.name, '阿豹')
    assert.equal(page.data.rule.id, 'rule_1')
    assert.equal(page.data.lifeStageLabel, '幼体')
    assert.equal(page.data.sexLabel, '公')
    assert.deepEqual(page.data.storageSummary, { mode: 'local', recordCount: 1, hasProfile: true })
  }),
  test('home redirects to onboarding when no profile exists', () => {
    global.wx = createWxMemory()
    const page = loadPage('../../pages/home/index.js')
    const redirectedTo = []
    global.wx.redirectTo = ({ url }) => redirectedTo.push(url)

    page.onShow()

    assert.deepEqual(redirectedTo, ['/pages/onboarding/index'])
  }),
  test('home builds today dashboard data from saved care data', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', {
      id: 'pet_1',
      name: '阿豹',
      species: 'leopardGecko',
      lifeStage: 'adult'
    })
    global.wx.setStorageSync('gecko.careRules', [{
      id: 'rule_1',
      petId: 'pet_1',
      feedingIntervalDays: 5,
      weightCheckIntervalDays: 14,
      weightDropWatchPercent: 10,
      temperatureRange: { warmZoneC: { min: 30, max: 32 }, coolZoneC: { min: 24, max: 27 } },
      humidityRange: { ambientPercent: { min: 30, max: 40 } }
    }])
    global.wx.setStorageSync('gecko.careRecords', [])
    const page = loadPage('../../pages/home/index.js')

    page.onShow()

    assert.equal(page.data.profile.name, '阿豹')
    assert.equal(page.data.tasks.length, 3)
    assert.equal(page.data.recommendedKnowledgeCards.length, 3)
  }),
  test('record form validates and saves a normalized care record', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', { id: 'pet_1', name: '阿豹' })
    const toasts = []
    const navigatedBack = []
    global.wx.showToast = (options) => toasts.push(options)
    global.wx.navigateBack = () => navigatedBack.push(true)
    const page = loadPage('../../pages/records/form.js')

    page.onLoad({ type: 'weight' })
    page.onSubmit({ detail: { value: { grams: '42.5', note: '晚饭前称重' } } })

    const records = global.wx.getStorageSync('gecko.careRecords')
    assert.equal(page.data.title, '体重记录')
    assert.equal(records.length, 1)
    assert.equal(records[0].petId, 'pet_1')
    assert.equal(records[0].type, 'weight')
    assert.equal(records[0].payload.grams, '42.5')
    assert.equal(records[0].note, '晚饭前称重')
    assert.equal(records[0].id.startsWith('record_'), true)
    assert.equal(toasts[0].title, '记录已保存')
    assert.equal(navigatedBack.length, 1)
  }),
  test('feeding submission persists completion when checkbox-group is selected', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', { id: 'pet_1', name: '阿豹' })
    const page = loadPage('../../pages/records/form.js')

    page.onSubmit({ detail: { value: { foodType: '蟋蟀', finished: ['yes'] } } })

    const records = global.wx.getStorageSync('gecko.careRecords')
    assert.equal(records[0].payload.finished, true)
  }),
  test('feeding submission persists incomplete when checkbox-group is unselected', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', { id: 'pet_1', name: '阿豹' })
    const page = loadPage('../../pages/records/form.js')

    page.onSubmit({ detail: { value: { foodType: '蟋蟀', finished: [] } } })

    const records = global.wx.getStorageSync('gecko.careRecords')
    assert.equal(records[0].payload.finished, false)
  })
]
