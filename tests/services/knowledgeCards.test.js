const { assert, test } = require('../assert')
const {
  KNOWLEDGE_CARDS,
  KNOWLEDGE_CARD_TOPIC_MAP,
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_SOURCES,
  KNOWLEDGE_TOPICS,
  getKnowledgeCardById,
  getKnowledgeSnippetById,
  getKnowledgeTopicById
} = require('../../data/knowledgeCards')

module.exports = [
  test('knowledge topics cover the first structured knowledge set', () => {
    const topicIds = KNOWLEDGE_TOPICS.map((topic) => topic.id).sort()
    assert.deepEqual(topicIds, [
      'arrival-adjustment',
      'environment-setup',
      'feeding-rhythm',
      'food-refusal-watch',
      'help-boundary',
      'humidity-temperature',
      'new-keeper-mistakes',
      'shedding-humid-hide',
      'stool-observation',
      'weight-trend'
    ])
  }),
  test('each topic references existing snippets and sources', () => {
    for (const topic of KNOWLEDGE_TOPICS) {
      assert.ok(topic.title, `${topic.id} should have title`)
      assert.ok(topic.summary, `${topic.id} should have summary`)
      assert.ok(Number.isFinite(topic.beginnerPriority), `${topic.id} should have beginner priority`)
      assert.ok(topic.snippetIds.length > 0, `${topic.id} should reference snippets`)
      for (const snippetId of topic.snippetIds) {
        assert.ok(getKnowledgeSnippetById(snippetId), `${topic.id} should reference existing snippet ${snippetId}`)
      }
      for (const sourceId of topic.sourceIds) {
        assert.ok(KNOWLEDGE_SOURCES[sourceId], `${topic.id} should reference existing source ${sourceId}`)
      }
    }
  }),
  test('each snippet has source and safety metadata', () => {
    for (const snippet of KNOWLEDGE_SNIPPETS) {
      assert.ok(getKnowledgeTopicById(snippet.topicId), `${snippet.id} should reference existing topic`)
      assert.ok(snippet.title, `${snippet.id} should have title`)
      assert.ok(snippet.question, `${snippet.id} should have question`)
      assert.ok(snippet.shortAnswer, `${snippet.id} should have short answer`)
      assert.ok(snippet.why, `${snippet.id} should have why`)
      assert.ok(snippet.howTo, `${snippet.id} should have howTo`)
      assert.ok(snippet.watchFor, `${snippet.id} should have watchFor`)
      assert.ok(snippet.seekHelpWhen, `${snippet.id} should have seekHelpWhen`)
      assert.equal(snippet.notMedicalAdvice, true, `${snippet.id} should not provide medical advice`)
      assert.ok(snippet.sourceIds.length > 0, `${snippet.id} should have sources`)
      assert.ok(snippet.prohibitedClaims.includes('确诊'), `${snippet.id} should prohibit diagnosis claims`)
      assert.ok(snippet.prohibitedClaims.includes('治疗方案'), `${snippet.id} should prohibit treatment claims`)
      assert.ok(snippet.prohibitedClaims.includes('用药建议'), `${snippet.id} should prohibit medication claims`)
      for (const sourceId of snippet.sourceIds) {
        assert.ok(KNOWLEDGE_SOURCES[sourceId], `${snippet.id} should reference existing source ${sourceId}`)
      }
    }
    for (const source of Object.values(KNOWLEDGE_SOURCES)) {
      assert.ok(source.publisher, `${source.id} should have publisher metadata`)
      assert.ok(source.accessedAt, `${source.id} should have accessed date metadata`)
    }
  }),
  test('humidity-temperature delivers multiple declared snippets', () => {
    const topic = getKnowledgeTopicById('humidity-temperature')
    assert.deepEqual(topic.snippetIds, [
      'temperature-gradient-recording',
      'temperature-humidity-continuous-deviation'
    ])
  }),
  test('legacy knowledge cards remain available', () => {
    const categories = KNOWLEDGE_CARDS.map((card) => card.category).sort()
    assert.deepEqual(categories, ['feeding', 'healthObservation', 'humidityTemperature', 'shedding', 'stool', 'weight'])
    assert.equal(getKnowledgeCardById('feeding-basics').title, '喂食节奏')
    assert.equal(KNOWLEDGE_CARD_TOPIC_MAP['feeding-basics'], 'feeding-rhythm')
  })
]
