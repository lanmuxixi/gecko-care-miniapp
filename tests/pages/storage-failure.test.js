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

function createThrowingWx({ read = false, write = false } = {}) {
  const store = new Map([['gecko.petProfile', { id: 'pet_1', name: '阿豹' }]])
  return {
    getStorageSync(key) {
      if (read) throw new Error('read unavailable')
      return store.get(key)
    },
    setStorageSync(key, value) {
      if (write) throw new Error('write unavailable')
      store.set(key, value)
    },
    removeStorageSync(key) { store.delete(key) },
    showToast() {},
    navigateBack() {},
    redirectTo() {},
    navigateTo() {}
  }
}

module.exports = [
  test('records list shows retry state and does not redirect on storage read failure', () => {
    global.wx = createThrowingWx({ read: true })
    const redirectedTo = []
    global.wx.redirectTo = ({ url }) => redirectedTo.push(url)
    const page = loadPage('../../pages/records/index.js')

    page.onShow()

    assert.deepEqual(redirectedTo, [])
    assert.equal(page.data.loadError, true)
  }),
  test('record form keeps the page open and shows retry toast on storage write failure', () => {
    global.wx = createThrowingWx({ write: true })
    const toasts = []
    const navigatedBack = []
    global.wx.showToast = (options) => toasts.push(options)
    global.wx.navigateBack = () => navigatedBack.push(true)
    const page = loadPage('../../pages/records/form.js')

    page.onLoad({ type: 'feeding' })
    page.onSubmit({ detail: { value: { foodType: '蟋蟀', finished: [] } } })

    assert.deepEqual(navigatedBack, [])
    assert.equal(toasts.at(-1).title, '保存失败，请重试')
  }),
  test('record form does not redirect when profile storage read fails', () => {
    global.wx = createThrowingWx({ read: true })
    const redirectedTo = []
    const toasts = []
    global.wx.redirectTo = ({ url }) => redirectedTo.push(url)
    global.wx.showToast = (options) => toasts.push(options)
    const page = loadPage('../../pages/records/form.js')

    page.onSubmit({ detail: { value: { foodType: '蟋蟀', finished: [] } } })

    assert.deepEqual(redirectedTo, [])
    assert.equal(toasts.at(-1).title, '数据读取失败，请重试')
  })
]
