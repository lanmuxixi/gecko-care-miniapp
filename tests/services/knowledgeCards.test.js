const { assert, test } = require('../assert')
const { KNOWLEDGE_CARDS, KNOWLEDGE_SOURCES, getKnowledgeCardById } = require('../../data/knowledgeCards')

module.exports = [
  test('knowledge cards cover all first-version categories', () => {
    const categories = KNOWLEDGE_CARDS.map((card) => card.category).sort()
    assert.deepEqual(categories, ['feeding', 'healthObservation', 'humidityTemperature', 'shedding', 'stool', 'weight'])
  }),
  test('each knowledge card has references', () => {
    for (const card of KNOWLEDGE_CARDS) {
      assert.ok(card.references.length > 0, `${card.id} should have references`)
      for (const referenceId of card.references) {
        assert.ok(KNOWLEDGE_SOURCES[referenceId], `${referenceId} should exist`)
      }
    }
  }),
  test('getKnowledgeCardById returns matching card', () => {
    assert.equal(getKnowledgeCardById('feeding-basics').title, '喂食节奏')
  })
]
