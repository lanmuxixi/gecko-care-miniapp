const { KNOWLEDGE_SOURCES, getKnowledgeCardById } = require('../../data/knowledgeCards')

Page({
  data: {
    card: null,
    references: []
  },
  onLoad(query) {
    const card = getKnowledgeCardById(query.id)
    if (!card) {
      wx.showToast({ title: '知识卡不存在', icon: 'none' })
      wx.navigateBack()
      return
    }
    this.setData({
      card,
      references: card.references.map((id) => KNOWLEDGE_SOURCES[id]).filter(Boolean)
    })
  }
})
