const {
  KNOWLEDGE_SOURCES,
  getKnowledgeCardById,
  getKnowledgeSnippetById
} = require('../../data/knowledgeCards')

Page({
  data: {
    card: null,
    references: []
  },
  onLoad(query) {
    const snippet = query.snippetId && getKnowledgeSnippetById(query.snippetId)
    const card = snippet
      ? {
          id: snippet.id,
          title: snippet.title,
          summary: snippet.shortAnswer,
          why: snippet.why,
          howTo: snippet.howTo,
          whenToWatch: snippet.watchFor
        }
      : getKnowledgeCardById(query.id)
    const referenceIds = snippet ? snippet.sourceIds : card && card.references
    if (!card) {
      wx.showToast({ title: '知识卡不存在', icon: 'none' })
      wx.navigateBack()
      return
    }
    this.setData({
      card,
      references: referenceIds.map((id) => KNOWLEDGE_SOURCES[id]).filter(Boolean)
    })
  }
})
