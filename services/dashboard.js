const { formatLocalDate, daysBetween, isSameLocalDate } = require('./date')

function recordsOfType(records, type) {
  return records
    .filter((record) => record.type === type)
    .sort((left, right) => new Date(right.recordedAt).getTime() - new Date(left.recordedAt).getTime())
}

function latestRecord(records, type) {
  return recordsOfType(records, type)[0] || null
}

function hasTodayRecord(records, type, today) {
  return recordsOfType(records, type).some((record) => isSameLocalDate(record.recordedAt, today))
}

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

function isRangeOutside(value, range) {
  if (value === undefined || value === null || value === '') {
    return false
  }

  const numberValue = Number(value)
  return numberValue < range.min || numberValue > range.max
}

function isTemperatureHumidityOutside(record, rule) {
  const payload = record.payload || {}
  return isRangeOutside(payload.warmZoneC, rule.temperatureRange.warmZoneC)
    || isRangeOutside(payload.coolZoneC, rule.temperatureRange.coolZoneC)
    || isRangeOutside(payload.humidityPercent, rule.humidityRange.ambientPercent)
}

function buildTasks({ profile, rule, records, today }) {
  const date = formatLocalDate(today)
  const tasks = []
  const latestFeeding = latestRecord(records, 'feeding')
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

  if (!hasTodayRecord(records, 'temperatureHumidity', today)) {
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

function buildRiskHints({ rule, records, today }) {
  const hints = []
  const latestFeeding = latestRecord(records, 'feeding')
  const temperatureRecords = recordsOfType(records, 'temperatureHumidity')
  const weightRecords = recordsOfType(records, 'weight')

  if (latestFeeding && daysBetween(latestFeeding.recordedAt, today) >= rule.feedingIntervalDays + 2) {
    hints.push({
      id: `hint-feedingGap-${formatLocalDate(today)}`,
      type: 'feedingGap',
      level: 'watch',
      title: '最近喂食记录有点少',
      message: '建议结合食欲和精神状态继续观察，必要时咨询专业人士。',
      suggestedAction: '记录下一次喂食或查看喂食节奏知识卡',
      relatedKnowledgeCardId: 'feeding-basics',
      generatedAt: new Date(today).toISOString()
    })
  }

  if (temperatureRecords.length >= 2 && temperatureRecords.slice(0, 2).every((record) => isTemperatureHumidityOutside(record, rule))) {
    hints.push({
      id: `hint-temperatureHumidityWatch-${formatLocalDate(today)}`,
      type: 'temperatureHumidityWatch',
      level: 'watch',
      title: '温湿度连续偏离建议范围',
      message: '建议先检查温湿度计位置、加热设备和湿躲避，再继续记录趋势。',
      suggestedAction: '查看温湿度观察知识卡',
      relatedKnowledgeCardId: 'humidity-temperature-basics',
      generatedAt: new Date(today).toISOString()
    })
  }

  if (weightRecords.length >= 2) {
    const latest = Number(weightRecords[0].payload.grams)
    const previous = Number(weightRecords[1].payload.grams)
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
        generatedAt: new Date(today).toISOString()
      })
    }
  }

  return hints
}

function buildRecommendedKnowledgeCards(tasks, riskHints, knowledgeCards) {
  const ids = [...tasks, ...riskHints].map((item) => item.relatedKnowledgeCardId).filter(Boolean)
  const uniqueIds = [...new Set(ids)]
  return uniqueIds.map((id) => knowledgeCards.find((card) => card.id === id)).filter(Boolean)
}

function buildTodayDashboard({ profile, rule, records = [], knowledgeCards = [], today = new Date() }) {
  if (!profile) {
    return {
      requiresProfile: true,
      profileSummary: null,
      tasks: [],
      riskHints: [],
      recommendedKnowledgeCards: []
    }
  }

  const tasks = buildTasks({ profile, rule, records, today })
  const riskHints = buildRiskHints({ rule, records, today })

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
    recommendedKnowledgeCards: buildRecommendedKnowledgeCards(tasks, riskHints, knowledgeCards)
  }
}

module.exports = { buildTodayDashboard }
