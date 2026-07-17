const { assert, test } = require('../assert')
const {
  StorageAccessError,
  createMemoryStorageAdapter,
  createWxStorageAdapter
} = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')

module.exports = [
  test('repository saves and reads one pet profile', () => {
    const repo = createCareRepository(createMemoryStorageAdapter())
    repo.savePetProfile({ id: 'pet_1', name: '阿豹', species: 'leopardGecko', createdAt: '2026-07-17T00:00:00.000Z', updatedAt: '2026-07-17T00:00:00.000Z' })
    assert.equal(repo.getPetProfile().name, '阿豹')
  }),
  test('repository upserts care records and sorts newest first', () => {
    const repo = createCareRepository(createMemoryStorageAdapter())
    repo.saveCareRecord({ id: 'record_1', petId: 'pet_1', type: 'feeding', recordedAt: '2026-07-16T00:00:00.000Z', source: 'manual', payload: {}, createdAt: '2026-07-16T00:00:00.000Z', updatedAt: '2026-07-16T00:00:00.000Z' })
    repo.saveCareRecord({ id: 'record_2', petId: 'pet_1', type: 'weight', recordedAt: '2026-07-17T00:00:00.000Z', source: 'manual', payload: { grams: 42 }, createdAt: '2026-07-17T00:00:00.000Z', updatedAt: '2026-07-17T00:00:00.000Z' })
    assert.deepEqual(repo.listCareRecords('pet_1').map((record) => record.id), ['record_2', 'record_1'])
  }),
  test('storage summary counts records and reports local mode', () => {
    const repo = createCareRepository(createMemoryStorageAdapter())
    repo.saveCareRecord({ id: 'record_1', petId: 'pet_1', type: 'feeding', recordedAt: '2026-07-17T00:00:00.000Z', source: 'manual', payload: {}, createdAt: '2026-07-17T00:00:00.000Z', updatedAt: '2026-07-17T00:00:00.000Z' })
    assert.deepEqual(repo.getStorageSummary(), { mode: 'local', recordCount: 1, hasProfile: false })
  }),
  test('wx adapter returns fallback only for empty storage values', () => {
    const adapter = createWxStorageAdapter({
      getStorageSync() { return '' },
      setStorageSync() {},
      removeStorageSync() {}
    })

    assert.deepEqual(adapter.get('missing', []), [])
  }),
  test('wx adapter wraps read failures in StorageAccessError', () => {
    const cause = new Error('read unavailable')
    const adapter = createWxStorageAdapter({
      getStorageSync() { throw cause },
      setStorageSync() {},
      removeStorageSync() {}
    })

    assert.throws(
      () => adapter.get('gecko.petProfile', null),
      (error) => error instanceof StorageAccessError
        && error.operation === 'get'
        && error.key === 'gecko.petProfile'
        && error.cause === cause
    )
  }),
  test('wx adapter wraps write and remove failures in StorageAccessError', () => {
    const adapter = createWxStorageAdapter({
      getStorageSync() {},
      setStorageSync() { throw new Error('write unavailable') },
      removeStorageSync() { throw new Error('remove unavailable') }
    })

    assert.throws(() => adapter.set('gecko.petProfile', {}), (error) => error instanceof StorageAccessError && error.operation === 'set')
    assert.throws(() => adapter.remove('gecko.petProfile'), (error) => error instanceof StorageAccessError && error.operation === 'remove')
  })
]
