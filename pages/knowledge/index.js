const { KNOWLEDGE_TOPICS } = require('../../data/knowledgeCards')
const { getKnowledgeSearchState, listBeginnerTopics } = require('../../services/knowledgeSearch')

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
    this.setData(getKnowledgeSearchState(event.detail.value))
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
