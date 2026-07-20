const { formatLocalDate, daysBetween } = require('./date')
const { recommendKnowledgeSnippets } = require('./knowledgeSearch')

/** @typedef {import('../types/core').DateInput} DateInput */
/** @typedef {import('../types/core').PetProfile} PetProfile */
/** @typedef {import('../types/core').CareRule} CareRule */
/** @typedef {import('../types/core').CareRecord} CareRecord */
/** @typedef {import('../types/core').KnowledgeCard} KnowledgeCard */
/** @typedef {import('../types/core').NumberRange} NumberRange */

/** @param {CareRecord[]} records @param {string} type */
function recordsOfType(records, type) {
  return records
    .filter((record) => record.type === type)
    .sort((left, right) => new Date(right.recordedAt).getTime() - new Date(left.recordedAt).getTime())
}

/** @param {CareRecord[]} records @param {string} type */
function latestRecord(records, type) {
  return recordsOfType(records, type)[0] || null
}

/** @param {unknown} value */
function isParseableDate(value) {
  const dateValue = typeof value === 'string' || typeof value === 'number' || value instanceof Date ? value : ''
  return hasValue(dateValue) && Number.isFinite(new Date(dateValue).getTime())
}

const ENVIRONMENT_FIELDS = ['warmZoneC', 'coolZoneC', 'humidityPercent']

/** @param {unknown} value */
function hasValue(value) {
  return value !== undefined && value !== null && (typeof value !== 'string' || value.trim() !== '')
}

/** @param {CareRecord} record */
function isValidTemperatureHumidityRecord(record) {
  const payload = record.payload || {}
  const suppliedValues = ENVIRONMENT_FIELDS.filter((field) => hasValue(payload[field])).map((field) => payload[field])
  return suppliedValues.length > 0 && suppliedValues.every((value) => Number.isFinite(Number(value)))
}

/** @param {CareRecord[]} records */
function environmentalRecords(records) {
  return recordsOfType(records, 'temperatureHumidity').filter(isValidTemperatureHumidityRecord)
}

/**
 * @param {{type: string, date: string, title: string, description: string, relatedRecordType: string, relatedKnowledgeCardId: string}} input
 */
function createTask({ type, date, title, description, relatedRecordType, relatedKnowledgeCardId }) {
  return {
    id: `task-${type}-${date}`,
    type,
    date,
    title,
    description,
    status: 'open',
    relatedRecordType,
    relatedKnowledgeCardId,
    futureSubscriptionConfig: null
  }
}

/** @param {unknown} value @param {NumberRange} range */
function isRangeOutside(value, range) {
  if (value === undefined || value === null || value === '') {
    return false
  }

  const numberValue = Number(value)
  if (!Number.isFinite(numberValue)) {
    return false
  }
  return numberValue < range.min || numberValue > range.max
}

/** @param {CareRecord} record @param {CareRule} rule */
function isTemperatureHumidityOutside(record, rule) {
  const payload = record.payload || {}
  return isRangeOutside(payload.warmZoneC, rule.temperatureRange.warmZoneC)
    || isRangeOutside(payload.coolZoneC, rule.temperatureRange.coolZoneC)
    || isRangeOutside(payload.humidityPercent, rule.humidityRange.ambientPercent)
}

/** @param {{profile: PetProfile, rule: CareRule, records: CareRecord[], today: DateInput}} input */
function buildTasks({ profile, rule, records, today }) {
  const date = formatLocalDate(today)
  const tasks = []
  const latestFeeding = latestRecord(records, 'feeding')
  const latestEnvironment = environmentalRecords(records)[0] || null
  const latestWeight = latestRecord(records, 'weight')

  if (!latestFeeding || daysBetween(latestFeeding.recordedAt, today) >= rule.feedingIntervalDays) {
    tasks.push(createTask({
      type: 'feeding',
      date,
      title: '今天看看食欲',
      description: `${profile.name} 到了建议喂食或观察食欲的时间。`,
      relatedRecordType: 'feeding',
      relatedKnowledgeCardId: 'feeding-basics'
    }))
  }

  const temperatureInterval = Number.isFinite(Number(rule.temperatureCheckIntervalDays)) ? Number(rule.temperatureCheckIntervalDays) : 1
  const humidityInterval = Number.isFinite(Number(rule.humidityCheckIntervalDays)) ? Number(rule.humidityCheckIntervalDays) : 1
  const environmentalInterval = Math.min(temperatureInterval, humidityInterval)
  if (!latestEnvironment || daysBetween(latestEnvironment.recordedAt, today) >= environmentalInterval) {
    tasks.push(createTask({
      type: 'temperatureHumidity',
      date,
      title: '记录温湿度',
      description: '填一下温区、冷区或湿度，帮助判断环境趋势。',
      relatedRecordType: 'temperatureHumidity',
      relatedKnowledgeCardId: 'humidity-temperature-basics'
    }))
  }

  if (!latestWeight || daysBetween(latestWeight.recordedAt, today) >= rule.weightCheckIntervalDays) {
    tasks.push(createTask({
      type: 'weight',
      date,
      title: '最近可以称重',
      description: '固定频率称重，看趋势比看单次数字更有用。',
      relatedRecordType: 'weight',
      relatedKnowledgeCardId: 'weight-watch'
    }))
  }

  return tasks
}

/** @param {{profile: PetProfile, rule: CareRule, records: CareRecord[], today: DateInput}} input */
function buildRiskHints({ profile, rule, records, today }) {
  const hints = []
  const latestFeeding = latestRecord(records, 'feeding')
  const temperatureRecords = environmentalRecords(records)
  const weightRecords = recordsOfType(records, 'weight')
  const feedingBaseline = [latestFeeding?.recordedAt, profile.arrivalDate, profile.createdAt].find(isParseableDate)

  if (temperatureRecords.length >= 2 && temperatureRecords.slice(0, 2).every((record) => isTemperatureHumidityOutside(record, rule))) {
    hints.push({
      id: `hint-temperatureHumidityWatch-${formatLocalDate(today)}`,
      type: 'temperatureHumidityWatch',
      level: 'watch',
      title: '温湿度连续偏离建议范围',
      message: '建议先检查温湿度计位置、加热设备和湿躲避，再继续记录趋势。',
      suggestedAction: '查看温湿度观察知识卡',
      relatedKnowledgeCardId: 'humidity-temperature-basics',
      generatedAt: new Date(today instanceof Date ? today.getTime() : today).toISOString()
    })
  }

  if (feedingBaseline && daysBetween(feedingBaseline, today) >= rule.feedingIntervalDays + 2) {
    hints.push({
      id: `hint-feedingGap-${formatLocalDate(today)}`,
      type: 'feedingGap',
      level: 'watch',
      title: '最近喂食记录有点少',
      message: '建议结合食欲和精神状态继续观察，必要时咨询专业人士。',
      suggestedAction: '记录下一次喂食或查看喂食节奏知识卡',
      relatedKnowledgeCardId: 'feeding-basics',
      generatedAt: new Date(today instanceof Date ? today.getTime() : today).toISOString()
    })
  }

  const latestWeight = weightRecords[0]
  const previousWeight = weightRecords[1]
  if (latestWeight && previousWeight) {
    const latest = Number(latestWeight.payload.grams)
    const previous = Number(previousWeight.payload.grams)
    const threshold = previous * (1 - rule.weightDropWatchPercent / 100)
    if (latest > 0 && previous > 0 && latest <= threshold) {
      hints.push({
        id: `hint-weightDropWatch-${formatLocalDate(today)}`,
        type: 'weightDropWatch',
        level: 'watch',
        title: '体重比上次记录下降较明显',
        message: '建议结合食欲、精神状态和后续体重继续观察。',
        suggestedAction: '查看体重趋势知识卡',
        relatedKnowledgeCardId: 'weight-watch',
        generatedAt: new Date(today instanceof Date ? today.getTime() : today).toISOString()
      })
    }
  }

  return hints
}

/**
 * @param {Array<{relatedKnowledgeCardId?: string | null}>} tasks
 * @param {Array<{relatedKnowledgeCardId?: string | null}>} riskHints
 * @param {KnowledgeCard[]} knowledgeCards
 */
function buildRecommendedKnowledgeCards(tasks, riskHints, knowledgeCards) {
  const ids = [...tasks, ...riskHints].map((item) => item.relatedKnowledgeCardId).filter(Boolean)
  const uniqueIds = [...new Set(ids)]
  return uniqueIds.map((id) => knowledgeCards.find((card) => card.id === id)).filter(Boolean)
}

/**
 * @param {{profile: PetProfile | null, rule: CareRule, records?: CareRecord[], knowledgeCards?: KnowledgeCard[], knowledgeTopics?: import('../types/core').KnowledgeTopic[], knowledgeSnippets?: import('../types/core').KnowledgeSnippet[], today?: DateInput}} input
 */
function buildTodayDashboard({
  profile,
  rule,
  records = [],
  knowledgeCards = [],
  knowledgeTopics = [],
  knowledgeSnippets = [],
  today = new Date()
}) {
  if (!profile) {
    return {
      requiresProfile: true,
      profileSummary: null,
      tasks: [],
      riskHints: [],
      recommendedKnowledgeCards: [],
      recommendedKnowledgeSnippets: []
    }
  }

  const tasks = buildTasks({ profile, rule, records, today })
  const riskHints = buildRiskHints({ profile, rule, records, today })

  return {
    requiresProfile: false,
    profileSummary: {
      id: profile.id,
      name: profile.name,
      species: profile.species,
      lifeStage: profile.lifeStage
    },
    tasks,
    riskHints,
    recommendedKnowledgeCards: buildRecommendedKnowledgeCards(tasks, riskHints, knowledgeCards),
    recommendedKnowledgeSnippets: recommendKnowledgeSnippets({
      tasks,
      riskHints,
      profile,
      records,
      today,
      topics: knowledgeTopics,
      snippets: knowledgeSnippets
    })
  }
}

module.exports = { buildTodayDashboard }
