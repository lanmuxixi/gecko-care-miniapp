const { createId: defaultCreateId } = require('./id')

/** @typedef {import('../types/core').CareRecord} CareRecord */
/** @typedef {import('../types/core').CareRecordInput} CareRecordInput */
/** @typedef {import('../types/core').RecordType} RecordType */

const RECORD_TYPES = ['feeding', 'temperatureHumidity', 'stool', 'shedding', 'weight', 'healthObservation']

/** @param {unknown} value */
function hasValue(value) {
  return value !== undefined && value !== null && (typeof value !== 'string' || value.trim() !== '')
}

/** @param {unknown} value */
function isPositiveNumber(value) {
  return hasValue(value) && Number(value) > 0
}

/** @param {unknown} value */
function isFiniteNumber(value) {
  return hasValue(value) && Number.isFinite(Number(value))
}

/** @param {CareRecordInput} input */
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
    /** @type {Array<[string, string]>} */
    const measurementFields = [
      ['warmZoneC', '温区温度'],
      ['coolZoneC', '冷区温度'],
      ['humidityPercent', '湿度']
    ]
    const hasTemperatureOrHumidity = measurementFields.some(([field]) => hasValue(payload[field]))
    if (!hasTemperatureOrHumidity) {
      errors.push('温湿度记录至少填写一个温度或湿度')
    } else {
      for (const [field, label] of measurementFields) {
        if (hasValue(payload[field]) && !isFiniteNumber(payload[field])) {
          errors.push(`${label}必须是有效数字`)
        }
      }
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

/**
 * @param {CareRecordInput & {petId: string, type: RecordType}} input
 * @param {{now?: Date, createId?: (prefix: string, now?: Date) => string}} [options]
 * @returns {CareRecord}
 */
function normalizeCareRecordInput(input, options = {}) {
  const now = options.now || new Date()
  const createId = options.createId || defaultCreateId
  const timestamp = now.toISOString()

  const payload = { ...(input.payload || {}) }
  if (input.type === 'temperatureHumidity') {
    for (const field of ['warmZoneC', 'coolZoneC', 'humidityPercent']) {
      if (hasValue(payload[field])) {
        payload[field] = Number(payload[field])
      } else {
        delete payload[field]
      }
    }
  }

  return {
    id: input.id || createId('record', now),
    petId: input.petId,
    type: input.type,
    recordedAt: input.recordedAt || timestamp,
    source: input.source || 'manual',
    payload,
    note: input.note || '',
    createdAt: input.createdAt || timestamp,
    updatedAt: timestamp
  }
}

module.exports = { RECORD_TYPES, validateCareRecordInput, normalizeCareRecordInput }
