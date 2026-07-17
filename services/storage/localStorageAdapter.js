/** @typedef {import('../../types/core').StorageAdapter} StorageAdapter */

class StorageAccessError extends Error {
  /** @param {'get'|'set'|'remove'} operation @param {string} key @param {unknown} cause */
  constructor(operation, key, cause) {
    super(`Storage ${operation} failed for ${key}`)
    this.name = 'StorageAccessError'
    this.operation = operation
    this.key = key
    this.cause = cause
  }
}

/**
 * @param {{getStorageSync(key: string): any, setStorageSync(key: string, value: any): void, removeStorageSync(key: string): void}} [storageApi]
 * @returns {StorageAdapter}
 */
function createWxStorageAdapter(storageApi) {
  const api = storageApi || wx
  return {
    get(key, fallbackValue) {
      try {
        const value = api.getStorageSync(key)
        return value === '' || value === undefined || value === null ? fallbackValue : value
      } catch (error) {
        throw new StorageAccessError('get', key, error)
      }
    },
    set(key, value) {
      try {
        api.setStorageSync(key, value)
        return value
      } catch (error) {
        throw new StorageAccessError('set', key, error)
      }
    },
    remove(key) {
      try {
        api.removeStorageSync(key)
      } catch (error) {
        throw new StorageAccessError('remove', key, error)
      }
    }
  }
}

/**
 * @param {Record<string, any>} [initialState]
 * @returns {StorageAdapter & {dump(): Record<string, any>}}
 */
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

module.exports = { StorageAccessError, createWxStorageAdapter, createMemoryStorageAdapter }
