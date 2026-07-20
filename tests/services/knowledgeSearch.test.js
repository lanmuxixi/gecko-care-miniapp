const { assert, test } = require('../assert')
const {
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_TOPICS
} = require('../../data/knowledgeCards')
const {
  listBeginnerTopics,
  listSnippetsByRecordType,
  listSnippetsByRiskHintType,
  listSnippetsByTopicId,
  recommendKnowledgeSnippets,
  searchKnowledge,
  getKnowledgeSearchState
} = require('../../services/knowledgeSearch')

module.exports = [
  test('listBeginnerTopics orders topics by beginner priority', () => {
    const topics = listBeginnerTopics()
    assert.equal(topics[0].id, 'arrival-adjustment')
    assert.equal(topics[1].id, 'food-refusal-watch')
  }),
  test('listSnippetsByTopicId returns snippets in topic order', () => {
    const snippets = listSnippetsByTopicId('humidity-temperature')
    assert.deepEqual(snippets.map((snippet) => snippet.id), [
      'temperature-gradient-recording',
      'temperature-humidity-continuous-deviation'
    ])
  }),
  test('listSnippetsByTopicId follows declared topic snippet order', () => {
    const customTopics = [{ id: 'custom-topic', snippetIds: ['second', 'first'] }]
    const customSnippets = [
      { id: 'first', topicId: 'custom-topic' },
      { id: 'undeclared', topicId: 'custom-topic' },
      { id: 'second', topicId: 'custom-topic' }
    ]

    const snippets = listSnippetsByTopicId('custom-topic', customSnippets, customTopics)

    assert.deepEqual(snippets.map((snippet) => snippet.id), ['second', 'first'])
  }),
  test('listSnippetsByRecordType returns related snippets', () => {
    const snippets = listSnippetsByRecordType('weight')
    assert.ok(snippets.some((snippet) => snippet.id === 'weight-trend-not-single-number'))
    assert.ok(snippets.some((snippet) => snippet.id === 'food-refusal-observe-first'))
  }),
  test('listSnippetsByRiskHintType returns related snippets', () => {
    const snippets = listSnippetsByRiskHintType('temperatureHumidityWatch')
    assert.ok(snippets.some((snippet) => snippet.id === 'temperature-gradient-recording'))
    assert.ok(snippets.some((snippet) => snippet.id === 'humid-hide-shedding-watch'))
  }),
  test('searchKnowledge ranks title and question matches before short answer matches', () => {
    const results = searchKnowledge('温区')
    assert.ok(results.length > 0)
    assert.equal(results[0].snippet.id, 'temperature-gradient-recording')
    assert.ok(results[0].matchedFields.includes('question') || results[0].matchedFields.includes('title'))
  }),
  test('searchKnowledge returns beginner topics for empty query', () => {
    const results = searchKnowledge('   ')
    assert.equal(results[0].id, 'arrival-adjustment')
    assert.equal(results[1].id, 'food-refusal-watch')
  }),
  test('getKnowledgeSearchState normalizes whitespace-only queries into an empty search state', () => {
    assert.deepEqual(getKnowledgeSearchState('   '), {
      searchQuery: '',
      searchResults: [],
      hasSearchResults: false
    })
  }),
  test('recommendKnowledgeSnippets prioritizes temperature risk snippets over feeding-gap snippets', () => {
    const recommendations = recommendKnowledgeSnippets({
      tasks: [{ type: 'feeding', relatedRecordType: 'feeding', relatedKnowledgeCardId: 'feeding-basics' }],
      riskHints: [
        { type: 'feedingGap', relatedKnowledgeCardId: 'feeding-basics' },
        { type: 'temperatureHumidityWatch', relatedKnowledgeCardId: 'humidity-temperature-basics' }
      ],
      profile: { createdAt: '2026-07-19T00:00:00.000Z' },
      records: [],
      today: new Date('2026-07-20T08:00:00.000Z'),
      limit: 3
    })
    assert.equal(recommendations[0].id, 'temperature-gradient-recording')
    assert.equal(recommendations[0].reason, '需要留意')
  }),
  test('recommendKnowledgeSnippets recommends arrival topics during first seven days', () => {
    const recommendations = recommendKnowledgeSnippets({
      tasks: [],
      riskHints: [],
      profile: { arrivalDate: '2026-07-18' },
      records: [],
      today: new Date('2026-07-20T08:00:00.000Z'),
      limit: 2
    })
    assert.equal(recommendations[0].id, 'arrival-first-week-calm')
    assert.equal(recommendations[0].topicTitle, '到家适应')
  }),
  test('recommendKnowledgeSnippets uses injected topic snippet order for first-week recommendations', () => {
    const topics = [
      { id: 'arrival-adjustment', title: '自定义到家适应', snippetIds: ['arrival-second', 'arrival-first'] },
      { id: 'environment-setup', title: '自定义环境布置', snippetIds: ['environment-first'] }
    ]
    const snippets = [
      { id: 'arrival-first', topicId: 'arrival-adjustment', relatedRecordTypes: [], relatedTaskTypes: [], relatedRiskHintTypes: [] },
      { id: 'arrival-second', topicId: 'arrival-adjustment', relatedRecordTypes: [], relatedTaskTypes: [], relatedRiskHintTypes: [] },
      { id: 'environment-first', topicId: 'environment-setup', relatedRecordTypes: [], relatedTaskTypes: [], relatedRiskHintTypes: [] }
    ]

    const recommendations = recommendKnowledgeSnippets({
      tasks: [],
      riskHints: [],
      profile: { arrivalDate: '2026-07-18' },
      records: [],
      today: new Date('2026-07-20T08:00:00.000Z'),
      topics,
      snippets,
      limit: 3
    })

    assert.deepEqual(recommendations.map((snippet) => snippet.id), ['arrival-second', 'arrival-first', 'environment-first'])
    assert.equal(recommendations[0].topicTitle, '自定义到家适应')
  }),
  test('recommendKnowledgeSnippets deduplicates snippets', () => {
    const recommendations = recommendKnowledgeSnippets({
      tasks: [
        { type: 'temperatureHumidity', relatedRecordType: 'temperatureHumidity', relatedKnowledgeCardId: 'humidity-temperature-basics' },
        { type: 'temperatureHumidity', relatedRecordType: 'temperatureHumidity', relatedKnowledgeCardId: 'humidity-temperature-basics' }
      ],
      riskHints: [],
      profile: null,
      records: [],
      today: new Date('2026-07-20T08:00:00.000Z'),
      limit: 5
    })
    const ids = recommendations.map((snippet) => snippet.id)
    assert.equal(ids.filter((id) => id === 'temperature-gradient-recording').length, 1)
  }),
  test('service accepts explicit test data', () => {
    const customTopics = [{
      id: 'custom-topic',
      title: '自定义主题',
      category: 'feeding',
      summary: '自定义摘要',
      beginnerPriority: 1,
      relatedRecordTypes: ['feeding'],
      relatedRuleTypes: [],
      snippetIds: ['custom-snippet'],
      sourceIds: ['custom-source']
    }]
    const customSnippets = [{
      id: 'custom-snippet',
      topicId: 'custom-topic',
      title: '自定义片段',
      question: '自定义问题',
      shortAnswer: '自定义回答',
      why: '自定义原因',
      howTo: '自定义做法',
      watchFor: '自定义留意',
      seekHelpWhen: '自定义求助',
      notMedicalAdvice: true,
      keywords: ['自定义'],
      relatedRecordTypes: ['feeding'],
      relatedTaskTypes: ['feeding'],
      relatedRiskHintTypes: [],
      sourceIds: ['custom-source'],
      prohibitedClaims: ['确诊', '治疗方案', '用药建议']
    }]
    assert.equal(listBeginnerTopics(customTopics)[0].id, 'custom-topic')
    assert.equal(listSnippetsByTopicId('custom-topic', customSnippets, customTopics)[0].id, 'custom-snippet')
    assert.equal(searchKnowledge('自定义', { topics: customTopics, snippets: customSnippets })[0].snippet.id, 'custom-snippet')
  })
]
