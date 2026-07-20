const { assert, test } = require('../assert')
const { buildTodayDashboard } = require('../../services/dashboard')
const {
  KNOWLEDGE_CARDS,
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_TOPICS
} = require('../../data/knowledgeCards')
const { createDefaultCareRule } = require('../../services/defaultRules')

const profile = {
  id: 'pet_1',
  name: '阿豹',
  species: 'leopardGecko',
  lifeStage: 'adult',
  arrivalDate: '2026-07-01',
  initialWeight: 42
}

const rule = createDefaultCareRule({
  petId: 'pet_1',
  lifeStage: 'adult',
  now: new Date('2026-07-01T00:00:00.000Z'),
  createId: () => 'rule_1'
})

module.exports = [
  test('dashboard requires profile before generating tasks', () => {
    const dashboard = buildTodayDashboard({ profile: null, rule, records: [], knowledgeCards: KNOWLEDGE_CARDS, today: '2026-07-17' })
    assert.equal(dashboard.requiresProfile, true)
    assert.deepEqual(dashboard.tasks, [])
  }),
  test('temperature task is hidden after today temperatureHumidity record', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_1', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-17T08:00:00+08:00', payload: { warmZoneC: 31 }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.tasks.some((task) => task.type === 'temperatureHumidity'), false)
  }),
  test('temperature task follows the stricter configured environmental interval', () => {
    const adjustedRule = {
      ...rule,
      temperatureCheckIntervalDays: 2,
      humidityCheckIntervalDays: 1
    }
    const dashboard = buildTodayDashboard({
      profile,
      rule: adjustedRule,
      records: [
        { id: 'record_1', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-16T08:00:00+08:00', payload: { warmZoneC: 31 }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.tasks.some((task) => task.type === 'temperatureHumidity'), true)
  }),
  test('temperature task stays hidden until the configured interval elapses', () => {
    const adjustedRule = {
      ...rule,
      temperatureCheckIntervalDays: 2,
      humidityCheckIntervalDays: 2
    }
    const dashboard = buildTodayDashboard({
      profile,
      rule: adjustedRule,
      records: [
        { id: 'record_1', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-16T08:00:00+08:00', payload: { humidityPercent: 35 }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.tasks.some((task) => task.type === 'temperatureHumidity'), false)
  }),
  test('malformed legacy environmental records do not complete the task', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_1', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-17T08:00:00+08:00', payload: { warmZoneC: 'not-a-number' }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.tasks.some((task) => task.type === 'temperatureHumidity'), true)
  }),
  test('long gap without feeding creates a gentle observation hint', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_1', petId: 'pet_1', type: 'feeding', recordedAt: '2026-07-01T08:00:00+08:00', payload: { foodType: '蟋蟀' }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'feedingGap'), true)
    assert.equal(dashboard.riskHints.find((hint) => hint.type === 'feedingGap').message.includes('确诊'), false)
  }),
  test('no feeding records use arrival date as the feeding-gap baseline', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'feedingGap'), true)
  }),
  test('malformed arrival date falls back to an old createdAt for feeding-gap hint', () => {
    const dashboard = buildTodayDashboard({
      profile: { ...profile, arrivalDate: 'not-a-date', createdAt: '2026-07-01T08:00:00+08:00' },
      rule,
      records: [],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'feedingGap'), true)
  }),
  test('malformed arrival date with recent createdAt does not create a premature feeding-gap hint', () => {
    const dashboard = buildTodayDashboard({
      profile: { ...profile, arrivalDate: 'not-a-date', createdAt: '2026-07-15T08:00:00+08:00' },
      rule,
      records: [],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'feedingGap'), false)
  }),
  test('no feeding records do not create a feeding-gap hint before the baseline interval elapses', () => {
    const dashboard = buildTodayDashboard({
      profile: { ...profile, arrivalDate: '', createdAt: '2026-07-15T08:00:00+08:00' },
      rule,
      records: [],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'feedingGap'), false)
  }),
  test('two latest temperatureHumidity records outside range create hint', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_2', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-17T08:00:00+08:00', payload: { warmZoneC: 35, humidityPercent: 50 }, source: 'manual' },
        { id: 'record_1', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-16T08:00:00+08:00', payload: { warmZoneC: 34, humidityPercent: 45 }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'temperatureHumidityWatch'), true)
  }),
  test('weight drop compared with previous record creates hint', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_2', petId: 'pet_1', type: 'weight', recordedAt: '2026-07-17T08:00:00+08:00', payload: { grams: 36 }, source: 'manual' },
        { id: 'record_1', petId: 'pet_1', type: 'weight', recordedAt: '2026-07-01T08:00:00+08:00', payload: { grams: 42 }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'weightDropWatch'), true)
  }),
  test('dashboard preserves risk hint order while prioritizing temperature snippets', () => {
    const profile = {
      id: 'pet-1',
      name: '阿豹',
      species: 'leopardGecko',
      lifeStage: 'adult',
      createdAt: '2026-07-01T00:00:00.000Z'
    }
    const rule = createDefaultCareRule({ petId: profile.id, lifeStage: 'adult', now: new Date('2026-07-01T00:00:00.000Z') })
    const records = [
      {
        id: 'record-1',
        petId: 'pet-1',
        type: 'temperatureHumidity',
        recordedAt: '2026-07-19T08:00:00.000Z',
        source: 'user',
        payload: { warmZoneC: 20, coolZoneC: 18, humidityPercent: 55 }
      },
      {
        id: 'record-2',
        petId: 'pet-1',
        type: 'temperatureHumidity',
        recordedAt: '2026-07-18T08:00:00.000Z',
        source: 'user',
        payload: { warmZoneC: 20, coolZoneC: 18, humidityPercent: 55 }
      }
    ]
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records,
      knowledgeCards: KNOWLEDGE_CARDS,
      knowledgeTopics: KNOWLEDGE_TOPICS,
      knowledgeSnippets: KNOWLEDGE_SNIPPETS,
      today: new Date('2026-07-20T08:00:00.000Z')
    })
    assert.deepEqual(dashboard.riskHints.map((hint) => hint.type), ['feedingGap', 'temperatureHumidityWatch'])
    assert.equal(dashboard.recommendedKnowledgeSnippets[0].id, 'temperature-gradient-recording')
    assert.equal(dashboard.recommendedKnowledgeSnippets[0].reason, '需要留意')
  })
]
