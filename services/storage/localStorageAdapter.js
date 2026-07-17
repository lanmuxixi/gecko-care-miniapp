function createWxStorageAdapter(storageApi) {
  const api = storageApi || wx
  return {
    get(key, fallbackValue) {
      try {
        const value = api.getStorageSync(key)
        return value === '' || value === undefined || value === null ? fallbackValue : value
      } catch (error) {
        return fallbackValue
      }
    },
    set(key, value) {
      api.setStorageSync(key, value)
      return value
    },
    remove(key) {
      api.removeStorageSync(key)
    }
  }
}

function createMemoryStorageAdapter(initialState = {}) {
  const state = { ...initialState }
  return {
    get(key, fallbackValue) {
      return Object.prototype.hasOwnProperty.call(state, key) ? state[key] : fallbackValue
    },
    set(key, value) {
      state[key] = value
      return value
    },
    remove(key) {
      delete state[key]
    },
    dump() {
      return { ...state }
    }
  }
}

module.exports = { createWxStorageAdapter, createMemoryStorageAdapter }
