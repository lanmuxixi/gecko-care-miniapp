const { createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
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
    sexLabel: ''
  },
  onShow() {
    const repo = createCareRepository(createWxStorageAdapter())
    const profile = repo.getPetProfile()
    const rule = profile ? repo.getCareRule(profile.id) : null
    this.setData({
      profile,
      rule,
      storageSummary: repo.getStorageSummary(),
      lifeStageLabel: profile ? lifeStageLabel(profile.lifeStage) : '',
      sexLabel: profile ? sexLabel(profile.sex) : ''
    })
  },
  goOnboarding() {
    wx.navigateTo({ url: '/pages/onboarding/index' })
  }
})
