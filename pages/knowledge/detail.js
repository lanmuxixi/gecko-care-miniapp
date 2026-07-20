const {
  KNOWLEDGE_CARD_TOPIC_MAP,
  KNOWLEDGE_SOURCES,
  getKnowledgeSnippetById,
  getKnowledgeTopicById
} = require('../../data/knowledgeCards')
const { listSnippetsByTopicId } = require('../../services/knowledgeSearch')

function uniqueSources(sourceIds) {
  return [...new Set(sourceIds)].map((id) => KNOWLEDGE_SOURCES[id]).filter(Boolean)
}

Page({
  data: {
    topic: null,
    snippets: [],
    selectedSnippetId: '',
    references: []
  },
  onLoad(query) {
    const snippet = query.snippetId ? getKnowledgeSnippetById(query.snippetId) : null
    const topicId = query.topicId || (snippet ? snippet.topicId : '') || KNOWLEDGE_CARD_TOPIC_MAP[query.id]
    const topic = getKnowledgeTopicById(topicId)
    if (!topic) {
      wx.showToast({ title: '知识内容不存在', icon: 'none' })
      wx.navigateBack()
      return
    }

    const snippets = listSnippetsByTopicId(topic.id)
    const sourceIds = [...topic.sourceIds, ...snippets.flatMap((item) => item.sourceIds)]
    this.setData({
      topic,
      snippets,
      selectedSnippetId: snippet ? snippet.id : '',
      references: uniqueSources(sourceIds)
    })
  }
})
