const { assert, test } = require('../assert')

function loadPage(pagePath) {
  let definition
  global.Page = (pageDefinition) => { definition = pageDefinition }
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
    getStorageSync(key) { return store.get(key) },
    setStorageSync(key, value) { store.set(key, value) },
    removeStorageSync(key) { store.delete(key) },
    showToast() {},
    navigateTo() {},
    redirectTo() {}
  }
}

module.exports = [
  test('records list preserves zero temperature and humidity values', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', { id: 'pet_1', name: '阿豹' })
    global.wx.setStorageSync('gecko.careRecords', [{
      id: 'record_1', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-17T08:00:00+08:00',
      payload: { warmZoneC: 0, coolZoneC: 0, humidityPercent: 0 }, source: 'manual'
    }])
    const page = loadPage('../../pages/records/index.js')

    page.onShow()

    assert.equal(page.data.records[0].description, '温区 0C · 冷区 0C · 湿度 0%')
  }),
  test('records list exposes compact local date text for display', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', { id: 'pet_1', name: '阿豹' })
    global.wx.setStorageSync('gecko.careRecords', [{
      id: 'record_1', petId: 'pet_1', type: 'feeding', recordedAt: '2026-07-17T08:09:00+08:00',
      payload: { foodType: '蟋蟀' }, source: 'manual'
    }])
    const page = loadPage('../../pages/records/index.js')

    page.onShow()

    assert.equal(page.data.records[0].displayRecordedAt, '07-17 08:09')
  }),
  test('records list summarizes feeding, shedding, and health observation details', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', { id: 'pet_1', name: '阿豹' })
    global.wx.setStorageSync('gecko.careRecords', [
      { id: 'feeding_1', petId: 'pet_1', type: 'feeding', recordedAt: '2026-07-17T08:00:00+08:00', payload: { foodType: '蟋蟀', quantity: 0, appetite: '一般', finished: false }, source: 'manual' },
      { id: 'shedding_1', petId: 'pet_1', type: 'shedding', recordedAt: '2026-07-16T08:00:00+08:00', payload: { complete: 'yes', note: '脚趾检查正常' }, source: 'manual' },
      { id: 'health_1', petId: 'pet_1', type: 'healthObservation', recordedAt: '2026-07-15T08:00:00+08:00', payload: { state: '精神正常', appetite: '一般', symptoms: '无明显异常' }, source: 'manual' }
    ])
    const page = loadPage('../../pages/records/index.js')

    page.onShow()

    assert.equal(page.data.records[0].description, '蟋蟀 0 一般 · 未吃完')
    assert.equal(page.data.records[1].description, '蜕皮完整 · 脚趾检查正常')
    assert.equal(page.data.records[2].description, '精神正常 · 食欲 一般 · 症状 无明显异常')
  }),
  test('note-only health observation uses a generic summary without duplicating the note', () => {
    global.wx = createWxMemory()
    global.wx.setStorageSync('gecko.petProfile', { id: 'pet_1', name: '阿豹' })
    global.wx.setStorageSync('gecko.careRecords', [{
      id: 'health_1', petId: 'pet_1', type: 'healthObservation', recordedAt: '2026-07-17T08:00:00+08:00',
      payload: {}, note: '今天活动量不错', source: 'manual'
    }])
    const page = loadPage('../../pages/records/index.js')

    page.onShow()

    assert.equal(page.data.records[0].description, '已记录观察')
    assert.equal(page.data.records[0].note, '今天活动量不错')
  })
]
