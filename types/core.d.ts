export type DateInput = Date | string
export type RecordType = 'feeding' | 'temperatureHumidity' | 'stool' | 'shedding' | 'weight' | 'healthObservation'

export interface PetProfile {
  id: string
  name: string
  species?: string
  sex?: string
  lifeStage?: string
  arrivalDate?: string
  initialWeight?: number | null
  createdAt?: string
  updatedAt?: string
}

export interface NumberRange {
  min: number
  max: number
}

export interface CareRule {
  id: string
  petId: string
  feedingIntervalDays: number
  temperatureCheckIntervalDays: number
  humidityCheckIntervalDays: number
  weightCheckIntervalDays: number
  stoolObservationEnabled: boolean
  sheddingObservationEnabled: boolean
  temperatureRange: {
    warmZoneC: NumberRange
    coolZoneC: NumberRange
  }
  humidityRange: {
    ambientPercent: NumberRange
    humidHideExpected?: boolean
  }
  weightDropWatchPercent: number
  sourceKnowledgeCardIds: string[]
  createdAt: string
  updatedAt: string
}

export interface CareRecord {
  id: string
  petId: string
  type: RecordType
  recordedAt: string
  source: string
  payload: Record<string, any>
  note?: string
  createdAt?: string
  updatedAt?: string
}

export interface CareRecordInput {
  id?: string
  petId?: string
  type: string
  recordedAt?: string
  source?: string
  payload?: Record<string, any>
  note?: string
  createdAt?: string
}

export interface KnowledgeCard {
  id: string
  category: string
  title: string
  summary: string
  why: string
  howTo: string
  whenToWatch: string
  references: string[]
}

export interface KnowledgeSource {
  id: string
  title: string
  url: string
}

export interface StorageAdapter {
  get<T>(key: string, fallbackValue: T): T
  set<T>(key: string, value: T): T
  remove(key: string): void
}

export interface CareRepository {
  getPetProfile(): PetProfile | null
  savePetProfile(profile: PetProfile): PetProfile
  getCareRule(petId: string): CareRule | null
  saveCareRule(rule: CareRule): CareRule
  listCareRecords(petId: string): CareRecord[]
  saveCareRecord(record: CareRecord): CareRecord
  deleteCareRecord(recordId: string): void
  getStorageSummary(): { mode: 'local'; recordCount: number; hasProfile: boolean }
}
