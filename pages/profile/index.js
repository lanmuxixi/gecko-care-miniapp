const { createDefaultCareRule, clampCareRuleAdjustments } = require('../../services/defaultRules')
const { StorageAccessError, createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')

function lifeStageLabel(value) {
  return { juvenile: '幼体', adult: '成体', unknown: '不确定' }[value] || '不确定'
}

function sexLabel(value) {
  return { male: '公', female: '母', unknown: '未知' }[value] || '未知'
}

Page({
  data: {
    profile: null,
    rule: null,
    storageSummary: null,
    lifeStageLabel: '',
    sexLabel: '',
    loadError: false
  },
  onShow() {
    const repo = createCareRepository(createWxStorageAdapter())
    try {
      const profile = repo.getPetProfile()
      let rule = profile ? repo.getCareRule(profile.id) : null
      if (profile && !rule) {
        rule = createDefaultCareRule({ petId: profile.id, lifeStage: profile.lifeStage })
        repo.saveCareRule(rule)
      }
      this.setData({
        profile,
        rule,
        storageSummary: repo.getStorageSummary(),
        lifeStageLabel: profile ? lifeStageLabel(profile.lifeStage) : '',
        sexLabel: profile ? sexLabel(profile.sex) : '',
        loadError: false
      })
    } catch (error) {
      if (!(error instanceof StorageAccessError)) throw error
      this.setData({
        profile: null,
        rule: null,
        storageSummary: null,
        lifeStageLabel: '',
        sexLabel: '',
        loadError: true
      })
      wx.showToast({ title: '数据读取失败，请重试', icon: 'none' })
    }
  },
  retryLoad() {
    this.onShow()
  },
  onRuleSubmit(event) {
    if (!this.data.rule) return
    const values = event.detail.value
    const rule = clampCareRuleAdjustments({
      ...this.data.rule,
      feedingIntervalDays: values.feedingIntervalDays,
      temperatureCheckIntervalDays: values.temperatureCheckIntervalDays,
      humidityCheckIntervalDays: values.humidityCheckIntervalDays,
      weightCheckIntervalDays: values.weightCheckIntervalDays,
      updatedAt: new Date().toISOString()
    })
    try {
      const repo = createCareRepository(createWxStorageAdapter())
      repo.saveCareRule(rule)
      this.setData({ rule })
      wx.showToast({ title: '提醒规则已保存', icon: 'success' })
    } catch (error) {
      if (!(error instanceof StorageAccessError)) throw error
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    }
  },
  goOnboarding() {
    wx.navigateTo({ url: '/pages/onboarding/index' })
  }
})
