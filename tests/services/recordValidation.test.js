const { assert, test } = require('../assert')
const { validateCareRecordInput, normalizeCareRecordInput } = require('../../services/recordValidation')

module.exports = [
  test('weight record requires positive grams', () => {
    assert.deepEqual(validateCareRecordInput({ type: 'weight', payload: { grams: -1 } }), {
      ok: false,
      errors: ['体重必须是正数']
    })
  }),
  test('temperatureHumidity record requires at least one measurement', () => {
    assert.deepEqual(validateCareRecordInput({ type: 'temperatureHumidity', payload: {} }), {
      ok: false,
      errors: ['温湿度记录至少填写一个温度或湿度']
    })
  }),
  test('feeding record requires food, quantity, or appetite', () => {
    assert.deepEqual(validateCareRecordInput({ type: 'feeding', payload: {} }), {
      ok: false,
      errors: ['喂食记录至少填写食物、数量或食欲状态']
    })
  }),
  test('normalizeCareRecordInput adds ids timestamps and manual source', () => {
    const record = normalizeCareRecordInput(
      { petId: 'pet_1', type: 'feeding', payload: { foodType: '蟋蟀' }, note: '吃完了' },
      { now: new Date('2026-07-17T00:00:00.000Z'), createId: () => 'record_1' }
    )

    assert.deepEqual(record, {
      id: 'record_1',
      petId: 'pet_1',
      type: 'feeding',
      recordedAt: '2026-07-17T00:00:00.000Z',
      source: 'manual',
      payload: { foodType: '蟋蟀' },
      note: '吃完了',
      createdAt: '2026-07-17T00:00:00.000Z',
      updatedAt: '2026-07-17T00:00:00.000Z'
    })
  })
]
