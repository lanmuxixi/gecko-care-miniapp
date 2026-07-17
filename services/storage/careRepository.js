const STORAGE_KEYS = {
  petProfile: 'gecko.petProfile',
  careRules: 'gecko.careRules',
  careRecords: 'gecko.careRecords'
}

function sortRecordsNewestFirst(records) {
  return [...records].sort((left, right) => new Date(right.recordedAt).getTime() - new Date(left.recordedAt).getTime())
}

function upsertById(items, item) {
  const index = items.findIndex((existing) => existing.id === item.id)
  if (index === -1) {
    return [...items, item]
  }
  return items.map((existing) => existing.id === item.id ? item : existing)
}

function createCareRepository(adapter) {
  function getCareRules() {
    return adapter.get(STORAGE_KEYS.careRules, [])
  }

  function getCareRecords() {
    return adapter.get(STORAGE_KEYS.careRecords, [])
  }

  return {
    getPetProfile() {
      return adapter.get(STORAGE_KEYS.petProfile, null)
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
