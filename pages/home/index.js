const { KNOWLEDGE_CARDS } = require('../../data/knowledgeCards')
const { buildTodayDashboard } = require('../../services/dashboard')
const { createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')

Page({
  data: {
    todayText: '',
    profile: null,
    tasks: [],
    riskHints: [],
    recommendedKnowledgeCards: []
  },
  onShow() {
    const repo = createCareRepository(createWxStorageAdapter())
    const profile = repo.getPetProfile()
    if (!profile) {
      wx.redirectTo({ url: '/pages/onboarding/index' })
      return
    }

    const rule = repo.getCareRule(profile.id)
    const records = repo.listCareRecords(profile.id)
    const dashboard = buildTodayDashboard({ profile, rule, records, knowledgeCards: KNOWLEDGE_CARDS, today: new Date() })

    this.setData({
      todayText: new Date().toLocaleDateString(),
      profile,
      tasks: dashboard.tasks,
      riskHints: dashboard.riskHints,
      recommendedKnowledgeCards: dashboard.recommendedKnowledgeCards
    })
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
