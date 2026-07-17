const { assert, test } = require('../assert')
const { createDefaultCareRule, clampCareRuleAdjustments } = require('../../services/defaultRules')

module.exports = [
  test('adult default rule uses conservative configurable values', () => {
    const rule = createDefaultCareRule({
      petId: 'pet_1',
      lifeStage: 'adult',
      now: new Date('2026-07-17T00:00:00+08:00'),
      createId: () => 'rule_1'
    })

    assert.equal(rule.id, 'rule_1')
    assert.equal(rule.petId, 'pet_1')
    assert.equal(rule.feedingIntervalDays, 5)
    assert.deepEqual(rule.temperatureRange.warmZoneC, { min: 28, max: 33 })
    assert.deepEqual(rule.humidityRange.ambientPercent, { min: 30, max: 40 })
    assert.equal(rule.weightDropWatchPercent, 10)
    assert.deepEqual(rule.sourceKnowledgeCardIds.sort(), ['feeding-basics', 'humidity-temperature-basics', 'weight-watch'])
  }),
  test('juvenile default rule has shorter feeding interval', () => {
    const rule = createDefaultCareRule({
      petId: 'pet_1',
      lifeStage: 'juvenile',
      now: new Date('2026-07-17T00:00:00+08:00'),
      createId: () => 'rule_1'
    })

    assert.equal(rule.feedingIntervalDays, 1)
  }),
  test('clampCareRuleAdjustments keeps user values in safe app range', () => {
    const clamped = clampCareRuleAdjustments({
      feedingIntervalDays: 99,
      temperatureCheckIntervalDays: 0,
      humidityCheckIntervalDays: 0,
      weightCheckIntervalDays: 365
    })

    assert.equal(clamped.feedingIntervalDays, 7)
    assert.equal(clamped.temperatureCheckIntervalDays, 1)
    assert.equal(clamped.humidityCheckIntervalDays, 1)
    assert.equal(clamped.weightCheckIntervalDays, 30)
  }),
  test('clampCareRuleAdjustments rounds decimal reminder intervals before clamping', () => {
    const clamped = clampCareRuleAdjustments({
      feedingIntervalDays: '2.6',
      temperatureCheckIntervalDays: '1.6',
      humidityCheckIntervalDays: '1.4',
      weightCheckIntervalDays: '14.5'
    })

    assert.equal(clamped.feedingIntervalDays, 3)
    assert.equal(clamped.temperatureCheckIntervalDays, 2)
    assert.equal(clamped.humidityCheckIntervalDays, 1)
    assert.equal(clamped.weightCheckIntervalDays, 15)
  }),
  test('clampCareRuleAdjustments uses minimums for empty and non-finite reminder intervals', () => {
    const clamped = clampCareRuleAdjustments({
      feedingIntervalDays: '',
      temperatureCheckIntervalDays: Infinity,
      humidityCheckIntervalDays: 'not-a-number',
      weightCheckIntervalDays: null
    })

    assert.equal(clamped.feedingIntervalDays, 1)
    assert.equal(clamped.temperatureCheckIntervalDays, 1)
    assert.equal(clamped.humidityCheckIntervalDays, 1)
    assert.equal(clamped.weightCheckIntervalDays, 7)
  })
]
