const { createId: defaultCreateId } = require('./id')

const RECORD_TYPES = ['feeding', 'temperatureHumidity', 'stool', 'shedding', 'weight', 'healthObservation']

function hasValue(value) {
  return value !== undefined && value !== null && value !== ''
}

function isPositiveNumber(value) {
  return hasValue(value) && Number(value) > 0
}

function validateCareRecordInput(input) {
  const errors = []
  const payload = input.payload || {}

  if (!RECORD_TYPES.includes(input.type)) {
    errors.push('记录类型不支持')
  }

  if (input.type === 'weight' && !isPositiveNumber(payload.grams)) {
    errors.push('体重必须是正数')
  }

  if (input.type === 'temperatureHumidity') {
    const hasTemperatureOrHumidity = hasValue(payload.warmZoneC) || hasValue(payload.coolZoneC) || hasValue(payload.humidityPercent)
    if (!hasTemperatureOrHumidity) {
      errors.push('温湿度记录至少填写一个温度或湿度')
    }
  }

  if (input.type === 'feeding') {
    const hasFeedingSignal = hasValue(payload.foodType) || hasValue(payload.quantity) || hasValue(payload.appetite)
    if (!hasFeedingSignal) {
      errors.push('喂食记录至少填写食物、数量或食欲状态')
    }
  }

  return { ok: errors.length === 0, errors }
}

function normalizeCareRecordInput(input, options = {}) {
  const now = options.now || new Date()
  const createId = options.createId || defaultCreateId
  const timestamp = now.toISOString()

  return {
    id: input.id || createId('record', now),
    petId: input.petId,
    type: input.type,
    recordedAt: input.recordedAt || timestamp,
    source: input.source || 'manual',
    payload: input.payload || {},
    note: input.note || '',
    createdAt: input.createdAt || timestamp,
    updatedAt: timestamp
  }
}

module.exports = { RECORD_TYPES, validateCareRecordInput, normalizeCareRecordInput }
