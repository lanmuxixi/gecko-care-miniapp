const {
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_TOPICS
} = require('../data/knowledgeCards')
const { daysBetween } = require('./date')

/** @typedef {import('../types/core').DateInput} DateInput */
/** @typedef {import('../types/core').KnowledgeSnippet} KnowledgeSnippet */
/** @typedef {import('../types/core').KnowledgeTopic} KnowledgeTopic */
/** @typedef {import('../types/core').RecommendedKnowledgeSnippet} RecommendedKnowledgeSnippet */
/** @typedef {import('../types/core').RecordType} RecordType */

/** @typedef {{type?: string, relatedRecordType?: string}} KnowledgeTask */
/** @typedef {{type?: string}} KnowledgeRiskHint */
/** @typedef {{arrivalDate?: DateInput, createdAt?: DateInput}} KnowledgeProfile */
/** @typedef {{type?: string, recordedAt?: DateInput}} KnowledgeRecord */
/** @typedef {{topics?: KnowledgeTopic[], snippets?: KnowledgeSnippet[]}} SearchOptions */
/** @typedef {{tasks?: KnowledgeTask[], riskHints?: KnowledgeRiskHint[], profile?: KnowledgeProfile | null, records?: KnowledgeRecord[], today?: DateInput, topics?: KnowledgeTopic[], snippets?: KnowledgeSnippet[], limit?: number}} RecommendationInput */
/** @typedef {{searchQuery: string, searchResults: import('../types/core').KnowledgeSearchResult[], hasSearchResults: boolean}} KnowledgeSearchState */

/** @param {KnowledgeTopic[]} topics */
function topicMap(topics) {
  return new Map(topics.map((topic) => [topic.id, topic]))
}

/** @param {string} query */
function normalizeQuery(query) {
  return String(query || '').trim().toLowerCase()
}

/** @param {unknown} value @param {string} query */
function includesText(value, query) {
  return String(value || '').toLowerCase().includes(query)
}

/** @param {RecommendedKnowledgeSnippet[]} items */
function uniqueById(items) {
  const seen = new Set()
  const result = []
  for (const item of items) {
    if (!item || seen.has(item.id)) continue
    seen.add(item.id)
    result.push(item)
  }
  return result
}

/** @param {KnowledgeSnippet} snippet @param {KnowledgeTopic[]} topics @param {string} reason @returns {RecommendedKnowledgeSnippet} */
function withTopic(snippet, topics, reason) {
  const topic = topicMap(topics).get(snippet.topicId)
  return {
    ...snippet,
    topicTitle: topic ? topic.title : '',
    reason
  }
}

/** @param {KnowledgeTopic[]} topics @returns {KnowledgeTopic[]} */
function listBeginnerTopics(topics = KNOWLEDGE_TOPICS) {
  return [...topics].sort((left, right) => left.beginnerPriority - right.beginnerPriority)
}

/** @param {string} topicId @param {KnowledgeSnippet[]} snippets @param {KnowledgeTopic[]} topics @returns {KnowledgeSnippet[]} */
function listSnippetsByTopicId(topicId, snippets = KNOWLEDGE_SNIPPETS, topics = KNOWLEDGE_TOPICS) {
  const topic = topicMap(topics).get(topicId)
  if (!topic) return []

  const snippetsById = new Map(snippets.map((snippet) => [snippet.id, snippet]))
  /** @type {KnowledgeSnippet[]} */
  const topicSnippets = []
  for (const snippetId of topic.snippetIds) {
    const snippet = snippetsById.get(snippetId)
    if (snippet) topicSnippets.push(snippet)
  }
  return topicSnippets
}

/** @param {RecordType} recordType @param {KnowledgeSnippet[]} snippets @returns {KnowledgeSnippet[]} */
function listSnippetsByRecordType(recordType, snippets = KNOWLEDGE_SNIPPETS) {
  return snippets.filter((snippet) => snippet.relatedRecordTypes.includes(recordType))
}

/** @param {string} riskHintType @param {KnowledgeSnippet[]} snippets @returns {KnowledgeSnippet[]} */
function listSnippetsByRiskHintType(riskHintType, snippets = KNOWLEDGE_SNIPPETS) {
  return snippets.filter((snippet) => snippet.relatedRiskHintTypes.includes(riskHintType))
}

/** @param {string} query @param {SearchOptions} options @returns {KnowledgeTopic[] | import('../types/core').KnowledgeSearchResult[]} */
function searchKnowledge(query, options = {}) {
  const topics = options.topics || KNOWLEDGE_TOPICS
  const snippets = options.snippets || KNOWLEDGE_SNIPPETS
  const normalizedQuery = normalizeQuery(query)

  if (!normalizedQuery) {
    return listBeginnerTopics(topics)
  }

  const topicsById = topicMap(topics)
  return snippets
    .map((snippet) => {
      const topic = topicsById.get(snippet.topicId)
      if (!topic) return null

      const matches = []
      let score = 0
      if (includesText(snippet.title, normalizedQuery)) {
        matches.push('title')
        score += 40
      }
      if (includesText(snippet.question, normalizedQuery)) {
        matches.push('question')
        score += 40
      }
      if (snippet.keywords.some((keyword) => includesText(keyword, normalizedQuery))) {
        matches.push('keywords')
        score += 30
      }
      if (snippet.relatedRecordTypes.some((recordType) => includesText(recordType, normalizedQuery))) {
        matches.push('relatedRecordTypes')
        score += 20
      }
      if (includesText(topic.title, normalizedQuery) || includesText(topic.summary, normalizedQuery)) {
        matches.push('topic')
        score += 10
      }
      if (includesText(snippet.shortAnswer, normalizedQuery)) {
        matches.push('shortAnswer')
        score += 5
      }

      if (score === 0) return null
      return { topic, snippet, score, matchedFields: matches }
    })
    .filter((result) => result !== null)
    .sort((left, right) => right.score - left.score || left.topic.beginnerPriority - right.topic.beginnerPriority)
}

/** @param {string} query @param {SearchOptions} options @returns {KnowledgeSearchState} */
function getKnowledgeSearchState(query, options = {}) {
  const searchQuery = normalizeQuery(query)
  if (!searchQuery) {
    return {
      searchQuery,
      searchResults: [],
      hasSearchResults: false
    }
  }

  const searchResults = /** @type {import('../types/core').KnowledgeSearchResult[]} */ (searchKnowledge(searchQuery, options))
  return {
    searchQuery,
    searchResults,
    hasSearchResults: searchResults.length > 0
  }
}

/** @param {KnowledgeProfile | null} profile @param {DateInput} today @returns {boolean} */
function isWithinFirstSevenDays(profile, today) {
  if (!profile) return false
  const baseline = profile.arrivalDate || profile.createdAt
  if (!baseline) return false
  const elapsed = daysBetween(baseline, today)
  return elapsed >= 0 && elapsed <= 6
}

/** @param {KnowledgeRiskHint} hint */
function riskHintRecommendationPriority(hint) {
  return hint.type === 'temperatureHumidityWatch' ? 0 : 1
}

/** @param {RecommendationInput} input @returns {RecommendedKnowledgeSnippet[]} */
function recommendKnowledgeSnippets(input = {}) {
  const tasks = input.tasks || []
  const riskHints = input.riskHints || []
  const profile = input.profile || null
  const records = input.records || []
  const today = input.today || new Date()
  const topics = input.topics || KNOWLEDGE_TOPICS
  const snippets = input.snippets || KNOWLEDGE_SNIPPETS
  const limit = Number.isFinite(Number(input.limit)) ? Number(input.limit) : 3
  const recommendations = []

  for (const hint of [...riskHints].sort((left, right) => riskHintRecommendationPriority(left) - riskHintRecommendationPriority(right))) {
    for (const snippet of listSnippetsByRiskHintType(/** @type {string} */ (hint.type), snippets)) {
      recommendations.push(withTopic(snippet, topics, '需要留意'))
    }
  }

  for (const task of tasks) {
    const taskType = task.relatedRecordType || task.type
    for (const snippet of snippets.filter((candidate) => candidate.relatedTaskTypes.includes(/** @type {string} */ (taskType)))) {
      recommendations.push(withTopic(snippet, topics, '今日任务'))
    }
  }

  if (isWithinFirstSevenDays(profile, today)) {
    for (const snippet of listSnippetsByTopicId('arrival-adjustment', snippets, topics)) {
      recommendations.push(withTopic(snippet, topics, '到家适应期'))
    }
    for (const snippet of listSnippetsByTopicId('environment-setup', snippets, topics)) {
      recommendations.push(withTopic(snippet, topics, '到家适应期'))
    }
  }

  const latestRecord = [...records].sort((left, right) => new Date(/** @type {DateInput} */ (right.recordedAt)).getTime() - new Date(/** @type {DateInput} */ (left.recordedAt)).getTime())[0]
  if (latestRecord) {
    for (const snippet of listSnippetsByRecordType(/** @type {RecordType} */ (latestRecord.type), snippets)) {
      recommendations.push(withTopic(snippet, topics, '最近记录'))
    }
  }

  return uniqueById(recommendations).slice(0, limit)
}

module.exports = {
  getKnowledgeSearchState,
  listBeginnerTopics,
  listSnippetsByRecordType,
  listSnippetsByRiskHintType,
  listSnippetsByTopicId,
  recommendKnowledgeSnippets,
  searchKnowledge
}
