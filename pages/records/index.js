const { StorageAccessError, createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')

const FILTERS = [
  { label: '全部', value: 'all' },
  { label: '喂食', value: 'feeding' },
  { label: '温湿度', value: 'temperatureHumidity' },
  { label: '排便', value: 'stool' },
  { label: '蜕皮', value: 'shedding' },
  { label: '体重', value: 'weight' },
  { label: '观察', value: 'healthObservation' }
]

function typeLabel(type) {
  return FILTERS.find((filter) => filter.value === type)?.label || '记录'
}

function describeRecord(record) {
  const payload = record.payload || {}
  if (record.type === 'feeding') return `${payload.foodType || '喂食'} ${payload.quantity || ''} ${payload.appetite || ''}`.trim()
  if (record.type === 'temperatureHumidity') return `温区 ${payload.warmZoneC || '-'}C · 冷区 ${payload.coolZoneC || '-'}C · 湿度 ${payload.humidityPercent || '-'}%`
  if (record.type === 'weight') return `${payload.grams}g`
  if (record.type === 'stool') return payload.status || '已记录排便观察'
  if (record.type === 'shedding') return payload.complete === 'yes' ? '蜕皮完整' : '记录了蜕皮状态'
  return payload.state || record.note || '已记录观察'
}

Page({
  data: {
    filters: FILTERS,
    activeFilter: 'all',
    records: [],
    loadError: false
  },
  onShow() {
    this.loadRecords()
  },
  loadRecords() {
    const repo = createCareRepository(createWxStorageAdapter())
    try {
      const profile = repo.getPetProfile()
      if (!profile) {
        wx.redirectTo({ url: '/pages/onboarding/index' })
        return
      }
      const records = repo.listCareRecords(profile.id).map((record) => ({
        ...record,
        label: typeLabel(record.type),
        description: describeRecord(record)
      }))
      this.setData({ records: this.filterRecords(records, this.data.activeFilter), loadError: false })
      this.allRecords = records
    } catch (error) {
      if (!(error instanceof StorageAccessError)) throw error
      this.allRecords = []
      this.setData({ records: [], loadError: true })
      wx.showToast({ title: '记录读取失败，请重试', icon: 'none' })
    }
  },
  retryLoad() {
    this.loadRecords()
  },
  filterRecords(records, activeFilter) {
    return activeFilter === 'all' ? records : records.filter((record) => record.type === activeFilter)
  },
  chooseFilter(event) {
    const activeFilter = event.currentTarget.dataset.value
    this.setData({
      activeFilter,
      records: this.filterRecords(this.allRecords || [], activeFilter)
    })
  },
  createRecord(event) {
    const type = event.currentTarget.dataset.type || 'feeding'
    wx.navigateTo({ url: `/pages/records/form?type=${type}` })
  }
})
