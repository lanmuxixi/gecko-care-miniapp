const { StorageAccessError, createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')
const { createDefaultCareRule } = require('../../services/defaultRules')
const { createId } = require('../../services/id')

function normalizeArrivalDate(value) {
  const arrivalDate = typeof value === 'string' ? value.trim() : ''
  return arrivalDate && Number.isFinite(new Date(arrivalDate).getTime()) ? arrivalDate : ''
}

Page({
  data: {
    lifeStageOptions: [
      { label: '幼体', value: 'juvenile' },
      { label: '成体', value: 'adult' },
      { label: '不确定', value: 'unknown' }
    ],
    sexOptions: [
      { label: '未知', value: 'unknown' },
      { label: '公', value: 'male' },
      { label: '母', value: 'female' }
    ],
    lifeStageIndex: 2,
    sexIndex: 0,
    arrivalDate: ''
  },
  onLifeStageChange(event) {
    this.setData({ lifeStageIndex: Number(event.detail.value) })
  },
  onSexChange(event) {
    this.setData({ sexIndex: Number(event.detail.value) })
  },
  onArrivalDateChange(event) {
    this.setData({ arrivalDate: event.detail.value })
  },
  onSubmit(event) {
    const values = event.detail.value
    const name = values.name && values.name.trim()
    if (!name) {
      wx.showToast({ title: '先给守宫起个名字', icon: 'none' })
      return
    }

    const now = new Date()
    const lifeStage = this.data.lifeStageOptions[this.data.lifeStageIndex].value
    const profile = {
      id: createId('pet', now),
      name,
      species: 'leopardGecko',
      sex: this.data.sexOptions[this.data.sexIndex].value,
      lifeStage,
      arrivalDate: normalizeArrivalDate(values.arrivalDate),
      initialWeight: values.initialWeight ? Number(values.initialWeight) : null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    }

    const rule = createDefaultCareRule({ petId: profile.id, lifeStage, now })
    const repo = createCareRepository(createWxStorageAdapter())
    try {
      repo.saveCareRule(rule)
      repo.savePetProfile(profile)
      wx.switchTab({ url: '/pages/home/index' })
    } catch (error) {
      if (!(error instanceof StorageAccessError)) throw error
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    }
  }
})
