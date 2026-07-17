/** @typedef {import('../../types/core').PetProfile} PetProfile */
/** @typedef {import('../../types/core').CareRule} CareRule */
/** @typedef {import('../../types/core').CareRecord} CareRecord */
/** @typedef {import('../../types/core').StorageAdapter} StorageAdapter */
/** @typedef {import('../../types/core').CareRepository} CareRepository */

const STORAGE_KEYS = {
  petProfile: 'gecko.petProfile',
  careRules: 'gecko.careRules',
  careRecords: 'gecko.careRecords'
}

/** @param {CareRecord[]} records */
function sortRecordsNewestFirst(records) {
  return [...records].sort((left, right) => new Date(right.recordedAt).getTime() - new Date(left.recordedAt).getTime())
}

/** @template {{id: string}} T @param {T[]} items @param {T} item @returns {T[]} */
function upsertById(items, item) {
  const index = items.findIndex((existing) => existing.id === item.id)
  if (index === -1) {
    return [...items, item]
  }
  return items.map((existing) => existing.id === item.id ? item : existing)
}

/** @param {StorageAdapter} adapter @returns {CareRepository} */
function createCareRepository(adapter) {
  function getCareRules() {
    return adapter.get(STORAGE_KEYS.careRules, /** @type {CareRule[]} */ ([]))
  }

  function getCareRecords() {
    return adapter.get(STORAGE_KEYS.careRecords, /** @type {CareRecord[]} */ ([]))
  }

  return {
    getPetProfile() {
      return adapter.get(STORAGE_KEYS.petProfile, /** @type {PetProfile | null} */ (null))
    },
    savePetProfile(profile) {
      return adapter.set(STORAGE_KEYS.petProfile, profile)
    },
    getCareRule(petId) {
      return getCareRules().find((rule) => rule.petId === petId) || null
    },
    saveCareRule(rule) {
      const nextRules = upsertById(getCareRules(), rule)
      adapter.set(STORAGE_KEYS.careRules, nextRules)
      return rule
    },
    listCareRecords(petId) {
      return sortRecordsNewestFirst(getCareRecords().filter((record) => record.petId === petId))
    },
    saveCareRecord(record) {
      const nextRecords = upsertById(getCareRecords(), record)
      adapter.set(STORAGE_KEYS.careRecords, nextRecords)
      return record
    },
    deleteCareRecord(recordId) {
      const nextRecords = getCareRecords().filter((record) => record.id !== recordId)
      adapter.set(STORAGE_KEYS.careRecords, nextRecords)
    },
    getStorageSummary() {
      return {
        mode: 'local',
        recordCount: getCareRecords().length,
        hasProfile: Boolean(adapter.get(STORAGE_KEYS.petProfile, null))
      }
    }
  }
}

module.exports = { STORAGE_KEYS, createCareRepository }
