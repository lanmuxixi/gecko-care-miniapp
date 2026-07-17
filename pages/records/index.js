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

function hasValue(value) {
  return value !== undefined && value !== null && (typeof value !== 'string' || value.trim() !== '')
}

function displayValue(value, fallback = '-') {
  return hasValue(value) ? String(value) : fallback
}

function padTimePart(value) {
  return String(value).padStart(2, '0')
}

function formatRecordedAt(value) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return displayValue(value)
  const month = padTimePart(date.getMonth() + 1)
  const day = padTimePart(date.getDate())
  const hour = padTimePart(date.getHours())
  const minute = padTimePart(date.getMinutes())
  return `${month}-${day} ${hour}:${minute}`
}

function describeRecord(record) {
  const payload = record.payload || {}
  if (record.type === 'feeding') {
    const details = [displayValue(payload.foodType, '喂食'), hasValue(payload.quantity) ? String(payload.quantity) : '', hasValue(payload.appetite) ? String(payload.appetite) : ''].filter(Boolean).join(' ')
    const completion = hasValue(payload.finished) ? (payload.finished ? '已吃完' : '未吃完') : ''
    return [details, completion].filter(Boolean).join(' · ')
  }
  if (record.type === 'temperatureHumidity') return `温区 ${displayValue(payload.warmZoneC)}C · 冷区 ${displayValue(payload.coolZoneC)}C · 湿度 ${displayValue(payload.humidityPercent)}%`
  if (record.type === 'weight') return `${displayValue(payload.grams)}g`
  if (record.type === 'stool') return displayValue(payload.status, '已记录排便观察')
  if (record.type === 'shedding') {
    const completion = payload.complete === 'yes' ? '蜕皮完整' : payload.complete === 'no' ? '蜕皮未完整' : hasValue(payload.complete) ? `蜕皮状态 ${payload.complete}` : '记录了蜕皮状态'
    return [completion, hasValue(payload.note) ? String(payload.note) : ''].filter(Boolean).join(' · ')
  }
  const details = [
    hasValue(payload.state) ? String(payload.state) : '',
    hasValue(payload.appetite) ? `食欲 ${payload.appetite}` : '',
    hasValue(payload.symptoms) ? `症状 ${payload.symptoms}` : ''
  ].filter(Boolean)
  return details.join(' · ') || '已记录观察'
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
        displayRecordedAt: formatRecordedAt(record.recordedAt),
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
