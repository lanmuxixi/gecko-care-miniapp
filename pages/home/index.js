const { KNOWLEDGE_CARDS } = require('../../data/knowledgeCards')
const { buildTodayDashboard } = require('../../services/dashboard')
const { createDefaultCareRule } = require('../../services/defaultRules')
const { StorageAccessError, createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')

Page({
  data: {
    todayText: '',
    profile: null,
    tasks: [],
    riskHints: [],
    recommendedKnowledgeCards: [],
    loadError: false
  },
  onShow() {
    const repo = createCareRepository(createWxStorageAdapter())
    try {
      const profile = repo.getPetProfile()
      if (!profile) {
        wx.redirectTo({ url: '/pages/onboarding/index' })
        return
      }

      let rule = repo.getCareRule(profile.id)
      if (!rule) {
        rule = createDefaultCareRule({ petId: profile.id, lifeStage: profile.lifeStage })
        repo.saveCareRule(rule)
      }
      const records = repo.listCareRecords(profile.id)
      const dashboard = buildTodayDashboard({ profile, rule, records, knowledgeCards: KNOWLEDGE_CARDS, today: new Date() })

      this.setData({
        todayText: new Date().toLocaleDateString(),
        profile,
        tasks: dashboard.tasks,
        riskHints: dashboard.riskHints,
        recommendedKnowledgeCards: dashboard.recommendedKnowledgeCards,
        loadError: false
      })
    } catch (error) {
      if (!(error instanceof StorageAccessError)) throw error
      this.setData({
        profile: null,
        tasks: [],
        riskHints: [],
        recommendedKnowledgeCards: [],
        loadError: true
      })
      wx.showToast({ title: '数据读取失败，请重试', icon: 'none' })
    }
  },
  retryLoad() {
    this.onShow()
  },
  openRecordForm(event) {
    const type = event.currentTarget.dataset.type
    wx.navigateTo({ url: `/pages/records/form?type=${type}` })
  },
  openKnowledge(event) {
    const id = event.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/knowledge/detail?id=${id}` })
  }
})
