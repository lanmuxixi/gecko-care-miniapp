const { StorageAccessError, createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')
const { validateCareRecordInput, normalizeCareRecordInput } = require('../../services/recordValidation')

const TYPE_LABELS = {
  feeding: '喂食记录',
  temperatureHumidity: '温湿度记录',
  stool: '排便记录',
  shedding: '蜕皮记录',
  weight: '体重记录',
  healthObservation: '健康观察'
}

Page({
  data: {
    type: 'feeding',
    title: TYPE_LABELS.feeding
  },
  onLoad(query) {
    const type = query.type || 'feeding'
    this.setData({ type, title: TYPE_LABELS[type] || '新增记录' })
  },
  onSubmit(event) {
    const repo = createCareRepository(createWxStorageAdapter())
    let profile
    try {
      profile = repo.getPetProfile()
    } catch (error) {
      if (!(error instanceof StorageAccessError)) throw error
      wx.showToast({ title: '数据读取失败，请重试', icon: 'none' })
      return
    }
    if (!profile) {
      wx.redirectTo({ url: '/pages/onboarding/index' })
      return
    }

    const values = event.detail.value
    const input = {
      petId: profile.id,
      type: this.data.type,
      payload: this.buildPayload(values),
      note: values.note || ''
    }

    const validation = validateCareRecordInput(input)
    if (!validation.ok) {
      wx.showToast({ title: validation.errors[0], icon: 'none' })
      return
    }

    try {
      repo.saveCareRecord(normalizeCareRecordInput(input))
      wx.showToast({ title: '记录已保存', icon: 'success' })
      wx.navigateBack()
    } catch (error) {
      if (!(error instanceof StorageAccessError)) throw error
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    }
  },
  buildPayload(values) {
    if (this.data.type === 'feeding') {
      const finished = Array.isArray(values.finished) ? values.finished.includes('yes') : values.finished === 'yes'
      return { foodType: values.foodType, quantity: values.quantity, appetite: values.appetite, finished }
    }
    if (this.data.type === 'temperatureHumidity') {
      return { warmZoneC: values.warmZoneC, coolZoneC: values.coolZoneC, humidityPercent: values.humidityPercent }
    }
    if (this.data.type === 'stool') {
      return { status: values.status }
    }
    if (this.data.type === 'shedding') {
      return { complete: values.complete, note: values.sheddingNote }
    }
    if (this.data.type === 'weight') {
      return { grams: values.grams }
    }
    return { state: values.state, appetite: values.appetite, symptoms: values.symptoms }
  }
})
