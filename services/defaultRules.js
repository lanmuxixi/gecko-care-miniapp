const { createId: defaultCreateId } = require('./id')

const RULE_LIMITS = {
  feedingIntervalDays: { min: 1, max: 7 },
  temperatureCheckIntervalDays: { min: 1, max: 2 },
  humidityCheckIntervalDays: { min: 1, max: 2 },
  weightCheckIntervalDays: { min: 7, max: 30 }
}

const FEEDING_INTERVAL_BY_LIFE_STAGE = {
  juvenile: 1,
  adult: 5,
  unknown: 3
}

function nowIso(now) {
  return now.toISOString()
}

function createDefaultCareRule({ petId, lifeStage = 'unknown', now = new Date(), createId = defaultCreateId }) {
  const timestamp = nowIso(now)
  return {
    id: createId('rule', now),
    petId,
    feedingIntervalDays: FEEDING_INTERVAL_BY_LIFE_STAGE[lifeStage] || FEEDING_INTERVAL_BY_LIFE_STAGE.unknown,
    temperatureCheckIntervalDays: 1,
    humidityCheckIntervalDays: 1,
    weightCheckIntervalDays: 14,
    stoolObservationEnabled: true,
    sheddingObservationEnabled: true,
    temperatureRange: {
      warmZoneC: { min: 28, max: 33 },
      coolZoneC: { min: 21, max: 27 }
    },
    humidityRange: {
      ambientPercent: { min: 30, max: 40 },
      humidHideExpected: true
    },
    weightDropWatchPercent: 10,
    sourceKnowledgeCardIds: ['feeding-basics', 'humidity-temperature-basics', 'weight-watch'],
    createdAt: timestamp,
    updatedAt: timestamp
  }
}

function clampNumber(value, min, max) {
  const numberValue = Number(value)
  if (Number.isNaN(numberValue)) {
    return min
  }
  return Math.min(Math.max(numberValue, min), max)
}

function clampCareRuleAdjustments(rule) {
  return {
    ...rule,
    feedingIntervalDays: clampNumber(rule.feedingIntervalDays, RULE_LIMITS.feedingIntervalDays.min, RULE_LIMITS.feedingIntervalDays.max),
    temperatureCheckIntervalDays: clampNumber(rule.temperatureCheckIntervalDays, RULE_LIMITS.temperatureCheckIntervalDays.min, RULE_LIMITS.temperatureCheckIntervalDays.max),
    humidityCheckIntervalDays: clampNumber(rule.humidityCheckIntervalDays, RULE_LIMITS.humidityCheckIntervalDays.min, RULE_LIMITS.humidityCheckIntervalDays.max),
    weightCheckIntervalDays: clampNumber(rule.weightCheckIntervalDays, RULE_LIMITS.weightCheckIntervalDays.min, RULE_LIMITS.weightCheckIntervalDays.max)
  }
}

module.exports = { RULE_LIMITS, createDefaultCareRule, clampCareRuleAdjustments }
