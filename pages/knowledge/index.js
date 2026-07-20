const { KNOWLEDGE_TOPICS } = require('../../data/knowledgeCards')
const { listBeginnerTopics, searchKnowledge } = require('../../services/knowledgeSearch')

const CATEGORIES = [
  { label: '全部', value: 'all' },
  { label: '喂食', value: 'feeding' },
  { label: '环境', value: 'environment' },
  { label: '温湿度', value: 'humidityTemperature' },
  { label: '蜕皮', value: 'shedding' },
  { label: '排便', value: 'stool' },
  { label: '体重', value: 'weight' },
  { label: '观察', value: 'healthObservation' }
]

function filterTopics(activeCategory) {
  if (activeCategory === 'all') {
    return listBeginnerTopics(KNOWLEDGE_TOPICS)
  }
  return listBeginnerTopics(KNOWLEDGE_TOPICS).filter((topic) => topic.category === activeCategory)
}

Page({
  data: {
    beginnerTopics: listBeginnerTopics(KNOWLEDGE_TOPICS).slice(0, 4),
    categories: CATEGORIES,
    activeCategory: 'all',
    topics: filterTopics('all'),
    searchQuery: '',
    searchResults: [],
    hasSearchResults: false
  },
  chooseCategory(event) {
    const activeCategory = event.currentTarget.dataset.value
    this.setData({
      activeCategory,
      topics: filterTopics(activeCategory)
    })
  },
  onSearchInput(event) {
    const searchQuery = String(event.detail.value || '').trim()
    const results = searchKnowledge(searchQuery)
    const searchResults = Array.isArray(results) && results[0] && results[0].snippet ? results : []
    this.setData({
      searchQuery,
      searchResults,
      hasSearchResults: searchResults.length > 0
    })
  },
  clearSearch() {
    this.setData({
      searchQuery: '',
      searchResults: [],
      hasSearchResults: false
    })
  },
  openTopic(event) {
    wx.navigateTo({ url: `/pages/knowledge/detail?topicId=${event.currentTarget.dataset.topicId}` })
  },
  openSnippet(event) {
    wx.navigateTo({ url: `/pages/knowledge/detail?snippetId=${event.currentTarget.dataset.snippetId}` })
  }
})
