# Leopard Gecko Care Mini Program Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first usable version of the leopard gecko care mini program: profile setup, today care dashboard, records, gentle risk hints, lightweight knowledge cards, and local-first storage.

**Architecture:** Keep pages thin and move product logic into CommonJS services that can run in both WeChat Mini Program pages and Node-based unit tests. The UI reads and writes through a repository backed by a storage adapter, so local storage can later be replaced with CloudBase without changing page logic. The dashboard is a computed view generated from profile, rules, records, and knowledge card content.

**Tech Stack:** Native WeChat Mini Program, CommonJS JavaScript, WXML, WXSS, WeChat local storage, Node.js unit tests, `miniprogram-api-typings`, `typescript --noEmit` for API shape checks.

## Global Constraints

- Product positioning: new-user care companion, not a veterinary diagnosis tool.
- First version supports one leopard gecko, while persisted entities still include `petId` where applicable.
- First version uses local storage only; pages must not call `wx.setStorageSync`, `wx.getStorageSync`, or `wx.removeStorageSync` directly.
- First version displays in-app task state only; subscription-message fields may exist in task objects but no push flow is implemented.
- First version accepts manual temperature and humidity records; record objects keep `source` for future device, import, or cloud data.
- Risk hints must use careful copy such as “建议继续观察”, “查看相关知识卡”, and “必要时咨询专业人士”; do not use “确诊”, “治疗”, or “疾病判断”.
- Temperature ranges, humidity ranges, and weight-drop watch thresholds must live in rule/content modules and link to knowledge card references, not page logic.
- Care defaults in this plan use source-backed, configurable ranges:
  - Ambient humidity: `30-40%`.
  - Warm zone: `28-33C`.
  - Cool zone: `21-27C`.
  - Weight-drop watch heuristic: `10%` compared with the previous recorded weight; this is a product observation threshold, not medical guidance.
- Current project directory may not be a Git repository. At execution start run `git status --short`; if it fails with “not a git repository”, ask the user whether to initialize Git. Commit steps assume Git exists.

---

## File Structure

- Modify `package.json`: add a local unit-test script.
- Modify `app.json`: register all pages and four tab entries.
- Modify `app.wxss`: global tokens, layout helpers, buttons, panels, form controls.
- Keep `app.js`: CloudBase placeholder stays; no business logic is added there.
- Create `tests/assert.js`: small assertion/test helper for Node.
- Create `tests/run-unit-tests.js`: discovers and runs `*.test.js`.
- Create `services/date.js`: local date formatting and date-difference helpers.
- Create `services/id.js`: stable ID generation helper.
- Create `data/knowledgeCards.js`: static knowledge cards and source references.
- Create `services/defaultRules.js`: profile-based default care rules and user-adjustment bounds.
- Create `services/storage/localStorageAdapter.js`: adapter over WeChat storage, plus in-memory adapter for tests.
- Create `services/storage/careRepository.js`: typed repository functions for profile, rules, and records.
- Create `services/recordValidation.js`: validate and normalize record form input.
- Create `services/dashboard.js`: generate today tasks, gentle risk hints, and recommended cards.
- Create `pages/onboarding/index.{js,json,wxml,wxss}`: first-use profile creation.
- Replace `pages/home/index.{js,json,wxml,wxss}`: today care dashboard.
- Create `pages/records/index.{js,json,wxml,wxss}`: record list and filters.
- Create `pages/records/form.{js,json,wxml,wxss}`: quick record form by type.
- Create `pages/knowledge/index.{js,json,wxml,wxss}`: knowledge card browser.
- Create `pages/knowledge/detail.{js,json,wxml,wxss}`: knowledge card detail.
- Create `pages/profile/index.{js,json,wxml,wxss}`: profile, rule summary, and local-data status.
- Create service tests under `tests/services/`.

## Source References For Care Content

Use these references in `data/knowledgeCards.js` and as source IDs in `services/defaultRules.js`:

- `rspca-leopard-gecko-care`: RSPCA leopard gecko care guidance, `https://www.rspca.org.uk/adviceandwelfare/pets/other/leopardgecko`
- `reptifiles-leopard-gecko-care`: ReptiFiles leopard gecko care sheet, `https://reptifiles.com/leopard-gecko-care/`
- `vca-leopard-gecko-care`: VCA leopard gecko care overview, `https://vcahospitals.com/know-your-pet/leopard-geckos-care-and-feeding`

## Task 1: Unit Test Harness

**Files:**
- Modify: `package.json`
- Create: `tests/assert.js`
- Create: `tests/run-unit-tests.js`
- Create: `tests/services/testHarness.test.js`

**Interfaces:**
- Produces: `npm test` command.
- Produces: `test(name: string, fn: Function)` and `assert` from `tests/assert.js`.

- [ ] **Step 1: Write the failing test**

Create `tests/services/testHarness.test.js`:

```js
const { assert, test } = require('../assert')

module.exports = [
  test('test harness runs exported test cases', () => {
    assert.equal(1 + 1, 2)
  })
]
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/services/testHarness.test.js`

Expected: FAIL because `package.json` does not have a `test` script or `tests/assert.js` does not exist.

- [ ] **Step 3: Add the test helper**

Create `tests/assert.js`:

```js
const assert = require('node:assert/strict')

function test(name, fn) {
  return { name, fn }
}

module.exports = { assert, test }
```

- [ ] **Step 4: Add the test runner**

Create `tests/run-unit-tests.js`:

```js
const fs = require('node:fs')
const path = require('node:path')

const requestedFiles = process.argv.slice(2)
const rootDir = path.resolve(__dirname)

function collectTestFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      return collectTestFiles(fullPath)
    }
    return entry.name.endsWith('.test.js') ? [fullPath] : []
  })
}

function resolveRequestedFile(filePath) {
  return path.resolve(process.cwd(), filePath)
}

async function run() {
  const files = requestedFiles.length > 0
    ? requestedFiles.map(resolveRequestedFile)
    : collectTestFiles(rootDir)

  let passed = 0
  let failed = 0

  for (const file of files) {
    const testCases = require(file)
    for (const testCase of testCases) {
      try {
        await testCase.fn()
        passed += 1
        console.log(`PASS ${path.relative(process.cwd(), file)} - ${testCase.name}`)
      } catch (error) {
        failed += 1
        console.error(`FAIL ${path.relative(process.cwd(), file)} - ${testCase.name}`)
        console.error(error.stack || error.message)
      }
    }
  }

  console.log(`\n${passed} passed, ${failed} failed`)
  if (failed > 0) {
    process.exitCode = 1
  }
}

run()
```

- [ ] **Step 5: Add the npm script**

Modify the `scripts` object in `package.json`:

```json
{
  "typecheck": "tsc --noEmit",
  "test": "node tests/run-unit-tests.js",
  "devtools:open": "/Users/bytedance/Applications/wechatwebdevtools.app/Contents/MacOS/cli open --project . --lang zh",
  "devtools:login": "/Users/bytedance/Applications/wechatwebdevtools.app/Contents/MacOS/cli login --lang zh",
  "devtools:build-npm": "/Users/bytedance/Applications/wechatwebdevtools.app/Contents/MacOS/cli build-npm --project . --lang zh",
  "ci:preview": "miniprogram-ci preview --pp ./ --pkp ./private.key --appid \"$WECHAT_APPID\" --uv 0.1.0 --ud \"local preview\"",
  "ci:upload": "miniprogram-ci upload --pp ./ --pkp ./private.key --appid \"$WECHAT_APPID\" --uv 0.1.0 --ud \"local upload\""
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- tests/services/testHarness.test.js`

Expected: PASS with `1 passed, 0 failed`.

- [ ] **Step 7: Commit**

```bash
git add package.json tests/assert.js tests/run-unit-tests.js tests/services/testHarness.test.js
git commit -m "test: add unit test harness"
```

## Task 2: Shared Date And ID Utilities

**Files:**
- Create: `services/date.js`
- Create: `services/id.js`
- Create: `tests/services/date.test.js`
- Create: `tests/services/id.test.js`

**Interfaces:**
- Produces: `formatLocalDate(date: Date|string): string`
- Produces: `startOfLocalDay(date: Date|string): Date`
- Produces: `daysBetween(from: Date|string, to: Date|string): number`
- Produces: `isSameLocalDate(left: Date|string, right: Date|string): boolean`
- Produces: `createId(prefix: string, now?: Date): string`

- [ ] **Step 1: Write date utility tests**

Create `tests/services/date.test.js`:

```js
const { assert, test } = require('../assert')
const { formatLocalDate, startOfLocalDay, daysBetween, isSameLocalDate } = require('../../services/date')

module.exports = [
  test('formatLocalDate returns yyyy-mm-dd', () => {
    assert.equal(formatLocalDate(new Date('2026-07-17T09:30:00+08:00')), '2026-07-17')
  }),
  test('startOfLocalDay keeps the local calendar date', () => {
    assert.equal(formatLocalDate(startOfLocalDay(new Date('2026-07-17T23:30:00+08:00'))), '2026-07-17')
  }),
  test('daysBetween counts calendar day distance', () => {
    assert.equal(daysBetween('2026-07-14', '2026-07-17'), 3)
  }),
  test('isSameLocalDate compares only local date', () => {
    assert.equal(isSameLocalDate('2026-07-17T08:00:00+08:00', '2026-07-17T21:00:00+08:00'), true)
  })
]
```

- [ ] **Step 2: Write ID utility tests**

Create `tests/services/id.test.js`:

```js
const { assert, test } = require('../assert')
const { createId } = require('../../services/id')

module.exports = [
  test('createId includes prefix and timestamp', () => {
    const id = createId('pet', new Date('2026-07-17T01:02:03.004Z'))
    assert.match(id, /^pet_20260717010203004_[a-z0-9]{6}$/)
  })
]
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test -- tests/services/date.test.js tests/services/id.test.js`

Expected: FAIL because `services/date.js` and `services/id.js` do not exist.

- [ ] **Step 4: Implement date utilities**

Create `services/date.js`:

```js
function toDate(value) {
  return value instanceof Date ? value : new Date(value)
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function formatLocalDate(value) {
  const date = toDate(value)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function startOfLocalDay(value) {
  const date = toDate(value)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function daysBetween(from, to) {
  const fromDay = startOfLocalDay(from).getTime()
  const toDay = startOfLocalDay(to).getTime()
  return Math.round((toDay - fromDay) / 86400000)
}

function isSameLocalDate(left, right) {
  return formatLocalDate(left) === formatLocalDate(right)
}

module.exports = { formatLocalDate, startOfLocalDay, daysBetween, isSameLocalDate }
```

- [ ] **Step 5: Implement ID utility**

Create `services/id.js`:

```js
function createId(prefix, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:.TZ]/g, '')
  const random = Math.random().toString(36).slice(2, 8).padEnd(6, '0')
  return `${prefix}_${stamp}_${random}`
}

module.exports = { createId }
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npm test -- tests/services/date.test.js tests/services/id.test.js`

Expected: PASS with `5 passed, 0 failed`.

- [ ] **Step 7: Commit**

```bash
git add services/date.js services/id.js tests/services/date.test.js tests/services/id.test.js
git commit -m "feat: add shared date and id utilities"
```

## Task 3: Knowledge Cards And Default Rules

**Files:**
- Create: `data/knowledgeCards.js`
- Create: `services/defaultRules.js`
- Create: `tests/services/defaultRules.test.js`
- Create: `tests/services/knowledgeCards.test.js`

**Interfaces:**
- Produces: `KNOWLEDGE_CARDS: KnowledgeCard[]`
- Produces: `KNOWLEDGE_SOURCES: Record<string, SourceReference>`
- Produces: `getKnowledgeCardById(id: string): KnowledgeCard|undefined`
- Produces: `createDefaultCareRule({ petId, lifeStage, now, createId }): CareRule`
- Produces: `clampCareRuleAdjustments(rule: CareRule): CareRule`

- [ ] **Step 1: Write knowledge card tests**

Create `tests/services/knowledgeCards.test.js`:

```js
const { assert, test } = require('../assert')
const { KNOWLEDGE_CARDS, KNOWLEDGE_SOURCES, getKnowledgeCardById } = require('../../data/knowledgeCards')

module.exports = [
  test('knowledge cards cover all first-version categories', () => {
    const categories = KNOWLEDGE_CARDS.map((card) => card.category).sort()
    assert.deepEqual(categories, ['feeding', 'healthObservation', 'humidityTemperature', 'shedding', 'stool', 'weight'])
  }),
  test('each knowledge card has references', () => {
    for (const card of KNOWLEDGE_CARDS) {
      assert.ok(card.references.length > 0, `${card.id} should have references`)
      for (const referenceId of card.references) {
        assert.ok(KNOWLEDGE_SOURCES[referenceId], `${referenceId} should exist`)
      }
    }
  }),
  test('getKnowledgeCardById returns matching card', () => {
    assert.equal(getKnowledgeCardById('feeding-basics').title, '喂食节奏')
  })
]
```

- [ ] **Step 2: Write default rule tests**

Create `tests/services/defaultRules.test.js`:

```js
const { assert, test } = require('../assert')
const { createDefaultCareRule, clampCareRuleAdjustments } = require('../../services/defaultRules')

module.exports = [
  test('adult default rule uses conservative configurable values', () => {
    const rule = createDefaultCareRule({
      petId: 'pet_1',
      lifeStage: 'adult',
      now: new Date('2026-07-17T00:00:00+08:00'),
      createId: () => 'rule_1'
    })

    assert.equal(rule.id, 'rule_1')
    assert.equal(rule.petId, 'pet_1')
    assert.equal(rule.feedingIntervalDays, 5)
    assert.deepEqual(rule.temperatureRange.warmZoneC, { min: 28, max: 33 })
    assert.deepEqual(rule.humidityRange.ambientPercent, { min: 30, max: 40 })
    assert.equal(rule.weightDropWatchPercent, 10)
    assert.deepEqual(rule.sourceKnowledgeCardIds.sort(), ['feeding-basics', 'humidity-temperature-basics', 'weight-watch'])
  }),
  test('juvenile default rule has shorter feeding interval', () => {
    const rule = createDefaultCareRule({
      petId: 'pet_1',
      lifeStage: 'juvenile',
      now: new Date('2026-07-17T00:00:00+08:00'),
      createId: () => 'rule_1'
    })

    assert.equal(rule.feedingIntervalDays, 1)
  }),
  test('clampCareRuleAdjustments keeps user values in safe app range', () => {
    const clamped = clampCareRuleAdjustments({
      feedingIntervalDays: 99,
      temperatureCheckIntervalDays: 0,
      humidityCheckIntervalDays: 0,
      weightCheckIntervalDays: 365
    })

    assert.equal(clamped.feedingIntervalDays, 7)
    assert.equal(clamped.temperatureCheckIntervalDays, 1)
    assert.equal(clamped.humidityCheckIntervalDays, 1)
    assert.equal(clamped.weightCheckIntervalDays, 30)
  })
]
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test -- tests/services/knowledgeCards.test.js tests/services/defaultRules.test.js`

Expected: FAIL because `data/knowledgeCards.js` and `services/defaultRules.js` do not exist.

- [ ] **Step 4: Implement knowledge cards**

Create `data/knowledgeCards.js`:

```js
const KNOWLEDGE_SOURCES = {
  'rspca-leopard-gecko-care': {
    id: 'rspca-leopard-gecko-care',
    title: 'RSPCA leopard gecko care guidance',
    url: 'https://www.rspca.org.uk/adviceandwelfare/pets/other/leopardgecko'
  },
  'reptifiles-leopard-gecko-care': {
    id: 'reptifiles-leopard-gecko-care',
    title: 'ReptiFiles leopard gecko care sheet',
    url: 'https://reptifiles.com/leopard-gecko-care/'
  },
  'vca-leopard-gecko-care': {
    id: 'vca-leopard-gecko-care',
    title: 'VCA leopard gecko care overview',
    url: 'https://vcahospitals.com/know-your-pet/leopard-geckos-care-and-feeding'
  }
}

const KNOWLEDGE_CARDS = [
  {
    id: 'feeding-basics',
    category: 'feeding',
    title: '喂食节奏',
    summary: '按年龄阶段安排喂食，记录食物、数量和食欲。',
    why: '稳定记录能帮助你判断守宫是否在适应环境，也能让提醒更贴近真实情况。',
    howTo: '幼体更频繁，成体可以拉开间隔；每次记录食物类型、数量和是否吃完。',
    whenToWatch: '连续多次明显不吃、精神状态变差或体重持续下降时，建议咨询有爬宠经验的专业人士。',
    references: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care']
  },
  {
    id: 'humidity-temperature-basics',
    category: 'humidityTemperature',
    title: '温湿度观察',
    summary: '分别记录温区、冷区和环境湿度，先看趋势，再看单次异常。',
    why: '豹纹守宫需要温度梯度，环境湿度也会影响蜕皮状态。',
    howTo: '把温度和湿度填进记录；如果连续偏离建议范围，先检查温湿度计位置、垫材和加热设备。',
    whenToWatch: '连续多次偏离建议范围，或同时出现拒食、精神差、蜕皮异常时，建议继续观察并咨询专业人士。',
    references: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'shedding-basics',
    category: 'shedding',
    title: '蜕皮观察',
    summary: '记录是否蜕皮完整，重点看脚趾、尾尖和眼周。',
    why: '不完整蜕皮可能和湿度、环境布置或个体状态有关。',
    howTo: '发现蜕皮后记录完整度；保持合适环境，并准备湿躲避。',
    whenToWatch: '反复蜕皮不完整、局部残留明显或状态变差时，建议寻求专业帮助。',
    references: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'stool-basics',
    category: 'stool',
    title: '排便记录',
    summary: '记录是否排便和大致状态，和喂食记录一起看。',
    why: '排便节奏会受喂食量、温度、适应期和个体差异影响。',
    howTo: '看到排便就记录日期和状态备注，不需要过度解读单次变化。',
    whenToWatch: '长时间没有排便且同时拒食、精神差或腹部异常时，建议咨询专业人士。',
    references: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'weight-watch',
    category: 'weight',
    title: '体重趋势',
    summary: '固定频率称重，看趋势，不用每天称。',
    why: '体重趋势比单次读数更有参考价值，也能帮助发现长期食欲变化。',
    howTo: '尽量在相似时间、相似状态下称重，并记录克数。',
    whenToWatch: '如果和上次记录相比下降明显，或连续下降，建议结合食欲和精神状态继续观察。',
    references: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'health-observation-basics',
    category: 'healthObservation',
    title: '异常观察',
    summary: '记录你看到的现象，不在小程序里做诊断。',
    why: '清晰记录能帮助你复盘环境变化，也能在咨询专业人士时提供背景。',
    howTo: '记录精神状态、食欲、行动、皮肤、排便等可观察信息。',
    whenToWatch: '出现持续拒食、明显精神差、异常肿胀、受伤或快速恶化时，建议及时咨询专业人士。',
    references: ['rspca-leopard-gecko-care', 'vca-leopard-gecko-care']
  }
]

function getKnowledgeCardById(id) {
  return KNOWLEDGE_CARDS.find((card) => card.id === id)
}

module.exports = { KNOWLEDGE_CARDS, KNOWLEDGE_SOURCES, getKnowledgeCardById }
```

- [ ] **Step 5: Implement default rules**

Create `services/defaultRules.js`:

```js
const { createId: defaultCreateId } = require('./id')

const RULE_LIMITS = {
  feedingIntervalDays: { min: 1, max: 7 },
  temperatureCheckIntervalDays: { min: 1, max: 2 },
  humidityCheckIntervalDays: { min: 1, max: 2 },
  weightCheckIntervalDays: { min: 7, max: 30 }
}

const FEEDING_INTERVAL_BY_LIFE_STAGE = {
  juvenile: 1,
  adult: 5,
  unknown: 3
}

function nowIso(now) {
  return now.toISOString()
}

function createDefaultCareRule({ petId, lifeStage = 'unknown', now = new Date(), createId = defaultCreateId }) {
  const timestamp = nowIso(now)
  return {
    id: createId('rule', now),
    petId,
    feedingIntervalDays: FEEDING_INTERVAL_BY_LIFE_STAGE[lifeStage] || FEEDING_INTERVAL_BY_LIFE_STAGE.unknown,
    temperatureCheckIntervalDays: 1,
    humidityCheckIntervalDays: 1,
    weightCheckIntervalDays: 14,
    stoolObservationEnabled: true,
    sheddingObservationEnabled: true,
    temperatureRange: {
      warmZoneC: { min: 28, max: 33 },
      coolZoneC: { min: 21, max: 27 }
    },
    humidityRange: {
      ambientPercent: { min: 30, max: 40 },
      humidHideExpected: true
    },
    weightDropWatchPercent: 10,
    sourceKnowledgeCardIds: ['feeding-basics', 'humidity-temperature-basics', 'weight-watch'],
    createdAt: timestamp,
    updatedAt: timestamp
  }
}

function clampNumber(value, min, max) {
  const numberValue = Number(value)
  if (Number.isNaN(numberValue)) {
    return min
  }
  return Math.min(Math.max(numberValue, min), max)
}

function clampCareRuleAdjustments(rule) {
  return {
    ...rule,
    feedingIntervalDays: clampNumber(rule.feedingIntervalDays, RULE_LIMITS.feedingIntervalDays.min, RULE_LIMITS.feedingIntervalDays.max),
    temperatureCheckIntervalDays: clampNumber(rule.temperatureCheckIntervalDays, RULE_LIMITS.temperatureCheckIntervalDays.min, RULE_LIMITS.temperatureCheckIntervalDays.max),
    humidityCheckIntervalDays: clampNumber(rule.humidityCheckIntervalDays, RULE_LIMITS.humidityCheckIntervalDays.min, RULE_LIMITS.humidityCheckIntervalDays.max),
    weightCheckIntervalDays: clampNumber(rule.weightCheckIntervalDays, RULE_LIMITS.weightCheckIntervalDays.min, RULE_LIMITS.weightCheckIntervalDays.max)
  }
}

module.exports = { RULE_LIMITS, createDefaultCareRule, clampCareRuleAdjustments }
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npm test -- tests/services/knowledgeCards.test.js tests/services/defaultRules.test.js`

Expected: PASS with `6 passed, 0 failed`.

- [ ] **Step 7: Commit**

```bash
git add data/knowledgeCards.js services/defaultRules.js tests/services/knowledgeCards.test.js tests/services/defaultRules.test.js
git commit -m "feat: add care knowledge and default rules"
```

## Task 4: Local Storage Adapter And Care Repository

**Files:**
- Create: `services/storage/localStorageAdapter.js`
- Create: `services/storage/careRepository.js`
- Create: `tests/services/storage.test.js`

**Interfaces:**
- Consumes: `createId(prefix, now)` from `services/id.js`.
- Produces: `createWxStorageAdapter(storageApi?: object): StorageAdapter`
- Produces: `createMemoryStorageAdapter(initialState?: object): StorageAdapter`
- Produces: `createCareRepository(adapter: StorageAdapter): CareRepository`
- `CareRepository` methods: `getPetProfile()`, `savePetProfile(profile)`, `getCareRule(petId)`, `saveCareRule(rule)`, `listCareRecords(petId)`, `saveCareRecord(record)`, `deleteCareRecord(recordId)`, `getStorageSummary()`.

- [ ] **Step 1: Write repository tests**

Create `tests/services/storage.test.js`:

```js
const { assert, test } = require('../assert')
const { createMemoryStorageAdapter } = require('../../services/storage/localStorageAdapter')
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
  })
]
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/services/storage.test.js`

Expected: FAIL because storage modules do not exist.

- [ ] **Step 3: Implement storage adapter**

Create `services/storage/localStorageAdapter.js`:

```js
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
```

- [ ] **Step 4: Implement repository**

Create `services/storage/careRepository.js`:

```js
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
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test -- tests/services/storage.test.js`

Expected: PASS with `3 passed, 0 failed`.

- [ ] **Step 6: Commit**

```bash
git add services/storage/localStorageAdapter.js services/storage/careRepository.js tests/services/storage.test.js
git commit -m "feat: add local care repository"
```

## Task 5: Record Validation And Normalization

**Files:**
- Create: `services/recordValidation.js`
- Create: `tests/services/recordValidation.test.js`

**Interfaces:**
- Consumes: `createId(prefix, now)` from `services/id.js`.
- Produces: `validateCareRecordInput(input): { ok: boolean, errors: string[] }`
- Produces: `normalizeCareRecordInput(input, options): CareRecord`

- [ ] **Step 1: Write validation tests**

Create `tests/services/recordValidation.test.js`:

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/services/recordValidation.test.js`

Expected: FAIL because `services/recordValidation.js` does not exist.

- [ ] **Step 3: Implement validation and normalization**

Create `services/recordValidation.js`:

```js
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/services/recordValidation.test.js`

Expected: PASS with `4 passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add services/recordValidation.js tests/services/recordValidation.test.js
git commit -m "feat: validate care records"
```

## Task 6: Dashboard Tasks And Gentle Risk Hints

**Files:**
- Create: `services/dashboard.js`
- Create: `tests/services/dashboard.test.js`

**Interfaces:**
- Consumes: `formatLocalDate`, `daysBetween`, `isSameLocalDate` from `services/date.js`.
- Consumes: `CareRule` shape from `services/defaultRules.js`.
- Produces: `buildTodayDashboard({ profile, rule, records, knowledgeCards, today }): DashboardView`
- `DashboardView`: `{ requiresProfile, profileSummary, tasks, riskHints, recommendedKnowledgeCards }`

- [ ] **Step 1: Write dashboard tests**

Create `tests/services/dashboard.test.js`:

```js
const { assert, test } = require('../assert')
const { buildTodayDashboard } = require('../../services/dashboard')
const { KNOWLEDGE_CARDS } = require('../../data/knowledgeCards')
const { createDefaultCareRule } = require('../../services/defaultRules')

const profile = {
  id: 'pet_1',
  name: '阿豹',
  species: 'leopardGecko',
  lifeStage: 'adult',
  arrivalDate: '2026-07-01',
  initialWeight: 42
}

const rule = createDefaultCareRule({
  petId: 'pet_1',
  lifeStage: 'adult',
  now: new Date('2026-07-01T00:00:00.000Z'),
  createId: () => 'rule_1'
})

module.exports = [
  test('dashboard requires profile before generating tasks', () => {
    const dashboard = buildTodayDashboard({ profile: null, rule, records: [], knowledgeCards: KNOWLEDGE_CARDS, today: '2026-07-17' })
    assert.equal(dashboard.requiresProfile, true)
    assert.deepEqual(dashboard.tasks, [])
  }),
  test('temperature task is hidden after today temperatureHumidity record', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_1', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-17T08:00:00+08:00', payload: { warmZoneC: 31 }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.tasks.some((task) => task.type === 'temperatureHumidity'), false)
  }),
  test('long gap without feeding creates a gentle observation hint', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_1', petId: 'pet_1', type: 'feeding', recordedAt: '2026-07-01T08:00:00+08:00', payload: { foodType: '蟋蟀' }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'feedingGap'), true)
    assert.equal(dashboard.riskHints.find((hint) => hint.type === 'feedingGap').message.includes('确诊'), false)
  }),
  test('two latest temperatureHumidity records outside range create hint', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_2', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-17T08:00:00+08:00', payload: { warmZoneC: 35, humidityPercent: 50 }, source: 'manual' },
        { id: 'record_1', petId: 'pet_1', type: 'temperatureHumidity', recordedAt: '2026-07-16T08:00:00+08:00', payload: { warmZoneC: 34, humidityPercent: 45 }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'temperatureHumidityWatch'), true)
  }),
  test('weight drop compared with previous record creates hint', () => {
    const dashboard = buildTodayDashboard({
      profile,
      rule,
      records: [
        { id: 'record_2', petId: 'pet_1', type: 'weight', recordedAt: '2026-07-17T08:00:00+08:00', payload: { grams: 36 }, source: 'manual' },
        { id: 'record_1', petId: 'pet_1', type: 'weight', recordedAt: '2026-07-01T08:00:00+08:00', payload: { grams: 42 }, source: 'manual' }
      ],
      knowledgeCards: KNOWLEDGE_CARDS,
      today: '2026-07-17'
    })

    assert.equal(dashboard.riskHints.some((hint) => hint.type === 'weightDropWatch'), true)
  })
]
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/services/dashboard.test.js`

Expected: FAIL because `services/dashboard.js` does not exist.

- [ ] **Step 3: Implement dashboard service**

Create `services/dashboard.js`:

```js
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/services/dashboard.test.js`

Expected: PASS with `5 passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add services/dashboard.js tests/services/dashboard.test.js
git commit -m "feat: generate daily care dashboard"
```

## Task 7: App Routes And Global Styling

**Files:**
- Modify: `app.json`
- Modify: `app.wxss`
- Create: `pages/onboarding/index.json`
- Create: `pages/records/index.json`
- Create: `pages/records/form.json`
- Create: `pages/knowledge/index.json`
- Create: `pages/knowledge/detail.json`
- Create: `pages/profile/index.json`

**Interfaces:**
- Produces: page routes used by `wx.navigateTo`, `wx.redirectTo`, and tab navigation.

- [ ] **Step 1: Modify app routes**

Replace `app.json` with:

```json
{
  "pages": [
    "pages/home/index",
    "pages/records/index",
    "pages/knowledge/index",
    "pages/profile/index",
    "pages/onboarding/index",
    "pages/records/form",
    "pages/knowledge/detail"
  ],
  "window": {
    "navigationBarTitleText": "守宫日记",
    "navigationBarBackgroundColor": "#1F7A5A",
    "navigationBarTextStyle": "white",
    "backgroundColor": "#F6F4EF",
    "backgroundTextStyle": "dark"
  },
  "tabBar": {
    "color": "#6F776F",
    "selectedColor": "#1F7A5A",
    "backgroundColor": "#FFFDF8",
    "borderStyle": "white",
    "list": [
      { "pagePath": "pages/home/index", "text": "今日" },
      { "pagePath": "pages/records/index", "text": "记录" },
      { "pagePath": "pages/knowledge/index", "text": "知识" },
      { "pagePath": "pages/profile/index", "text": "我的" }
    ]
  },
  "style": "v2",
  "sitemapLocation": "sitemap.json",
  "lazyCodeLoading": "requiredComponents"
}
```

- [ ] **Step 2: Add page JSON files**

Create `pages/onboarding/index.json`:

```json
{ "navigationBarTitleText": "创建守宫档案" }
```

Create `pages/records/index.json`:

```json
{ "navigationBarTitleText": "饲养记录" }
```

Create `pages/records/form.json`:

```json
{ "navigationBarTitleText": "新增记录" }
```

Create `pages/knowledge/index.json`:

```json
{ "navigationBarTitleText": "知识卡" }
```

Create `pages/knowledge/detail.json`:

```json
{ "navigationBarTitleText": "知识详情" }
```

Create `pages/profile/index.json`:

```json
{ "navigationBarTitleText": "我的" }
```

- [ ] **Step 3: Replace global styles**

Replace `app.wxss` with:

```css
page {
  background: #f6f4ef;
  color: #19231f;
  font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
}

.page {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 32rpx;
}

.section-title {
  font-size: 34rpx;
  font-weight: 700;
  line-height: 1.3;
}

.muted {
  color: #6f776f;
}

.panel {
  border: 1rpx solid #ded8cc;
  border-radius: 8rpx;
  background: #fffdf8;
  padding: 28rpx;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
}

.primary-button,
.secondary-button {
  min-height: 80rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
  font-weight: 700;
}

.primary-button {
  background: #1f7a5a;
  color: #ffffff;
}

.secondary-button {
  border: 1rpx solid #1f7a5a;
  background: #ffffff;
  color: #1f7a5a;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.field-label {
  color: #4f5a52;
  font-size: 26rpx;
}

.input,
.textarea,
.picker-value {
  box-sizing: border-box;
  width: 100%;
  min-height: 76rpx;
  border: 1rpx solid #d9d5ca;
  border-radius: 8rpx;
  background: #ffffff;
  padding: 18rpx 20rpx;
  font-size: 28rpx;
}

.textarea {
  min-height: 150rpx;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.chip {
  border: 1rpx solid #d9d5ca;
  border-radius: 999rpx;
  background: #ffffff;
  padding: 12rpx 22rpx;
  color: #4f5a52;
  font-size: 25rpx;
}

.chip.active {
  border-color: #1f7a5a;
  background: #e7f2ed;
  color: #1f7a5a;
  font-weight: 700;
}
```

- [ ] **Step 4: Verify route and type checks**

Run: `npm run typecheck`

Expected: PASS with no TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add app.json app.wxss pages/onboarding/index.json pages/records/index.json pages/records/form.json pages/knowledge/index.json pages/knowledge/detail.json pages/profile/index.json
git commit -m "feat: register care app pages"
```

## Task 8: Onboarding And Profile Pages

**Files:**
- Create: `pages/onboarding/index.js`
- Create: `pages/onboarding/index.wxml`
- Create: `pages/onboarding/index.wxss`
- Create: `pages/profile/index.js`
- Create: `pages/profile/index.wxml`
- Create: `pages/profile/index.wxss`

**Interfaces:**
- Consumes: `createWxStorageAdapter()` and `createCareRepository(adapter)`.
- Consumes: `createDefaultCareRule({ petId, lifeStage })`.
- Produces: saved `PetProfile` and matching `CareRule`.

- [ ] **Step 1: Implement onboarding page logic**

Create `pages/onboarding/index.js`:

```js
const { createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')
const { createDefaultCareRule } = require('../../services/defaultRules')
const { createId } = require('../../services/id')

Page({
  data: {
    lifeStageOptions: [
      { label: '幼体', value: 'juvenile' },
      { label: '成体', value: 'adult' },
      { label: '不确定', value: 'unknown' }
    ],
    sexOptions: [
      { label: '未知', value: 'unknown' },
      { label: '公', value: 'male' },
      { label: '母', value: 'female' }
    ],
    lifeStageIndex: 2,
    sexIndex: 0
  },
  onLifeStageChange(event) {
    this.setData({ lifeStageIndex: Number(event.detail.value) })
  },
  onSexChange(event) {
    this.setData({ sexIndex: Number(event.detail.value) })
  },
  onSubmit(event) {
    const values = event.detail.value
    const name = values.name && values.name.trim()
    if (!name) {
      wx.showToast({ title: '先给守宫起个名字', icon: 'none' })
      return
    }

    const now = new Date()
    const lifeStage = this.data.lifeStageOptions[this.data.lifeStageIndex].value
    const profile = {
      id: createId('pet', now),
      name,
      species: 'leopardGecko',
      sex: this.data.sexOptions[this.data.sexIndex].value,
      lifeStage,
      arrivalDate: values.arrivalDate || '',
      initialWeight: values.initialWeight ? Number(values.initialWeight) : null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    }

    const repo = createCareRepository(createWxStorageAdapter())
    repo.savePetProfile(profile)
    repo.saveCareRule(createDefaultCareRule({ petId: profile.id, lifeStage, now }))
    wx.switchTab({ url: '/pages/home/index' })
  }
})
```

- [ ] **Step 2: Implement onboarding template**

Create `pages/onboarding/index.wxml`:

```xml
<view class="page onboarding-page stack">
  <view class="intro">
    <view class="eyebrow">第一步</view>
    <view class="title">给你的守宫建个档案</view>
    <view class="subtitle">档案会决定默认提醒节奏，之后可以在“我的”里调整。</view>
  </view>

  <form class="panel stack" bindsubmit="onSubmit">
    <view class="field">
      <text class="field-label">名字</text>
      <input class="input" name="name" placeholder="例如：阿豹" />
    </view>

    <view class="field">
      <text class="field-label">年龄阶段</text>
      <picker mode="selector" range="{{lifeStageOptions}}" range-key="label" value="{{lifeStageIndex}}" bindchange="onLifeStageChange">
        <view class="picker-value">{{lifeStageOptions[lifeStageIndex].label}}</view>
      </picker>
    </view>

    <view class="field">
      <text class="field-label">性别</text>
      <picker mode="selector" range="{{sexOptions}}" range-key="label" value="{{sexIndex}}" bindchange="onSexChange">
        <view class="picker-value">{{sexOptions[sexIndex].label}}</view>
      </picker>
    </view>

    <view class="field">
      <text class="field-label">到家日期</text>
      <input class="input" name="arrivalDate" placeholder="2026-07-17" />
    </view>

    <view class="field">
      <text class="field-label">初始体重（克）</text>
      <input class="input" name="initialWeight" type="digit" placeholder="可先不填" />
    </view>

    <button class="primary-button" form-type="submit">进入今日照护</button>
  </form>
</view>
```

- [ ] **Step 3: Implement onboarding styles**

Create `pages/onboarding/index.wxss`:

```css
.intro {
  padding-top: 32rpx;
}

.eyebrow {
  color: #1f7a5a;
  font-size: 24rpx;
  font-weight: 700;
}

.title {
  margin-top: 12rpx;
  font-size: 48rpx;
  font-weight: 800;
  line-height: 1.15;
}

.subtitle {
  margin-top: 16rpx;
  color: #5f675f;
  font-size: 28rpx;
  line-height: 1.55;
}
```

- [ ] **Step 4: Implement profile page logic**

Create `pages/profile/index.js`:

```js
const { createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')

function lifeStageLabel(value) {
  return { juvenile: '幼体', adult: '成体', unknown: '不确定' }[value] || '不确定'
}

function sexLabel(value) {
  return { male: '公', female: '母', unknown: '未知' }[value] || '未知'
}

Page({
  data: {
    profile: null,
    rule: null,
    storageSummary: null,
    lifeStageLabel: '',
    sexLabel: ''
  },
  onShow() {
    const repo = createCareRepository(createWxStorageAdapter())
    const profile = repo.getPetProfile()
    const rule = profile ? repo.getCareRule(profile.id) : null
    this.setData({
      profile,
      rule,
      storageSummary: repo.getStorageSummary(),
      lifeStageLabel: profile ? lifeStageLabel(profile.lifeStage) : '',
      sexLabel: profile ? sexLabel(profile.sex) : ''
    })
  },
  goOnboarding() {
    wx.navigateTo({ url: '/pages/onboarding/index' })
  }
})
```

- [ ] **Step 5: Implement profile template**

Create `pages/profile/index.wxml`:

```xml
<view class="page profile-page stack">
  <view class="section-title">我的</view>

  <view wx:if="{{profile}}" class="panel stack">
    <view class="row">
      <text class="name">{{profile.name}}</text>
      <text class="badge">豹纹守宫</text>
    </view>
    <view class="info-row"><text>年龄阶段</text><text>{{lifeStageLabel}}</text></view>
    <view class="info-row"><text>性别</text><text>{{sexLabel}}</text></view>
    <view class="info-row"><text>到家日期</text><text>{{profile.arrivalDate || '未填写'}}</text></view>
    <view class="info-row"><text>初始体重</text><text>{{profile.initialWeight || '未填写'}}{{profile.initialWeight ? 'g' : ''}}</text></view>
  </view>

  <view wx:else class="panel stack">
    <text class="muted">还没有守宫档案。</text>
    <button class="primary-button" bindtap="goOnboarding">创建档案</button>
  </view>

  <view wx:if="{{rule}}" class="panel stack">
    <view class="section-title small">提醒规则</view>
    <view class="info-row"><text>喂食间隔</text><text>{{rule.feedingIntervalDays}} 天</text></view>
    <view class="info-row"><text>温湿度记录</text><text>每天</text></view>
    <view class="info-row"><text>称重间隔</text><text>{{rule.weightCheckIntervalDays}} 天</text></view>
  </view>

  <view wx:if="{{storageSummary}}" class="panel stack">
    <view class="section-title small">本地数据</view>
    <view class="info-row"><text>存储方式</text><text>本机小程序数据</text></view>
    <view class="info-row"><text>记录数量</text><text>{{storageSummary.recordCount}}</text></view>
    <text class="muted">第一版不提供跨设备同步。</text>
  </view>
</view>
```

- [ ] **Step 6: Implement profile styles**

Create `pages/profile/index.wxss`:

```css
.name {
  font-size: 40rpx;
  font-weight: 800;
}

.badge {
  border-radius: 999rpx;
  background: #e7f2ed;
  padding: 8rpx 18rpx;
  color: #1f7a5a;
  font-size: 24rpx;
  font-weight: 700;
}

.info-row {
  display: flex;
  justify-content: space-between;
  gap: 24rpx;
  border-top: 1rpx solid #eee9df;
  padding-top: 18rpx;
  color: #4f5a52;
  font-size: 28rpx;
}

.small {
  font-size: 30rpx;
}
```

- [ ] **Step 7: Verify manually and with typecheck**

Run: `npm run typecheck`

Expected: PASS with no TypeScript errors.

Manual check in WeChat DevTools:

1. Open the project.
2. Navigate to `/pages/onboarding/index`.
3. Submit a name.
4. Confirm the app switches to the home tab.
5. Open “我的” and confirm profile, rule summary, and local-data notice appear.

- [ ] **Step 8: Commit**

```bash
git add pages/onboarding/index.js pages/onboarding/index.wxml pages/onboarding/index.wxss pages/profile/index.js pages/profile/index.wxml pages/profile/index.wxss
git commit -m "feat: add profile onboarding"
```

## Task 9: Today Care Dashboard Page

**Files:**
- Modify: `pages/home/index.js`
- Modify: `pages/home/index.wxml`
- Modify: `pages/home/index.wxss`

**Interfaces:**
- Consumes: `buildTodayDashboard(...)`.
- Consumes: repository methods from `createCareRepository(...)`.
- Produces: home dashboard that redirects to onboarding when profile is missing.

- [ ] **Step 1: Replace home page logic**

Replace `pages/home/index.js` with:

```js
const { KNOWLEDGE_CARDS } = require('../../data/knowledgeCards')
const { buildTodayDashboard } = require('../../services/dashboard')
const { createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')

Page({
  data: {
    todayText: '',
    profile: null,
    tasks: [],
    riskHints: [],
    recommendedKnowledgeCards: []
  },
  onShow() {
    const repo = createCareRepository(createWxStorageAdapter())
    const profile = repo.getPetProfile()
    if (!profile) {
      wx.redirectTo({ url: '/pages/onboarding/index' })
      return
    }

    const rule = repo.getCareRule(profile.id)
    const records = repo.listCareRecords(profile.id)
    const dashboard = buildTodayDashboard({ profile, rule, records, knowledgeCards: KNOWLEDGE_CARDS, today: new Date() })

    this.setData({
      todayText: new Date().toLocaleDateString(),
      profile,
      tasks: dashboard.tasks,
      riskHints: dashboard.riskHints,
      recommendedKnowledgeCards: dashboard.recommendedKnowledgeCards
    })
  },
  openRecordForm(event) {
    const type = event.currentTarget.dataset.type
    wx.navigateTo({ url: `/pages/records/form?type=${type}` })
  },
  openKnowledge(event) {
    const id = event.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/knowledge/detail?id=${id}` })
  }
})
```

- [ ] **Step 2: Replace home page template**

Replace `pages/home/index.wxml` with:

```xml
<view class="page home-page stack">
  <view class="hero">
    <view class="eyebrow">{{todayText}}</view>
    <view class="title">{{profile.name}} 今天要做什么？</view>
    <view class="subtitle">看一眼任务，顺手记一笔，慢慢就有自己的照护节奏。</view>
  </view>

  <view class="panel stack">
    <view class="row">
      <view class="section-title">今日任务</view>
      <text class="muted">{{tasks.length}} 项</text>
    </view>
    <view wx:if="{{tasks.length === 0}}" class="empty">今天的核心记录已经完成。</view>
    <view wx:for="{{tasks}}" wx:key="id" class="task-row" bindtap="openRecordForm" data-type="{{item.relatedRecordType}}">
      <view>
        <view class="task-title">{{item.title}}</view>
        <view class="task-desc">{{item.description}}</view>
      </view>
      <text class="task-action">记录</text>
    </view>
  </view>

  <view wx:if="{{riskHints.length}}" class="panel stack watch-panel">
    <view class="section-title">需要留意</view>
    <view wx:for="{{riskHints}}" wx:key="id" class="hint-row" bindtap="openKnowledge" data-id="{{item.relatedKnowledgeCardId}}">
      <view class="hint-title">{{item.title}}</view>
      <view class="hint-message">{{item.message}}</view>
      <view class="hint-action">{{item.suggestedAction}}</view>
    </view>
  </view>

  <view class="panel stack">
    <view class="section-title">快速记录</view>
    <view class="quick-grid">
      <button class="secondary-button" bindtap="openRecordForm" data-type="feeding">喂食</button>
      <button class="secondary-button" bindtap="openRecordForm" data-type="temperatureHumidity">温湿度</button>
      <button class="secondary-button" bindtap="openRecordForm" data-type="stool">排便</button>
      <button class="secondary-button" bindtap="openRecordForm" data-type="shedding">蜕皮</button>
      <button class="secondary-button" bindtap="openRecordForm" data-type="weight">体重</button>
      <button class="secondary-button" bindtap="openRecordForm" data-type="healthObservation">观察</button>
    </view>
  </view>

  <view wx:if="{{recommendedKnowledgeCards.length}}" class="panel stack">
    <view class="section-title">推荐知识卡</view>
    <view wx:for="{{recommendedKnowledgeCards}}" wx:key="id" class="knowledge-row" bindtap="openKnowledge" data-id="{{item.id}}">
      <view class="task-title">{{item.title}}</view>
      <view class="task-desc">{{item.summary}}</view>
    </view>
  </view>
</view>
```

- [ ] **Step 3: Replace home page styles**

Replace `pages/home/index.wxss` with:

```css
.hero {
  padding: 32rpx 0 8rpx;
}

.eyebrow {
  color: #1f7a5a;
  font-size: 24rpx;
  font-weight: 700;
}

.title {
  margin-top: 12rpx;
  font-size: 48rpx;
  font-weight: 800;
  line-height: 1.16;
}

.subtitle,
.task-desc,
.hint-message,
.empty {
  color: #5f675f;
  font-size: 27rpx;
  line-height: 1.55;
}

.task-row,
.knowledge-row,
.hint-row {
  border-top: 1rpx solid #eee9df;
  padding-top: 22rpx;
}

.task-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
}

.task-title,
.hint-title {
  font-size: 30rpx;
  font-weight: 700;
}

.task-action,
.hint-action {
  color: #1f7a5a;
  font-size: 26rpx;
  font-weight: 700;
  white-space: nowrap;
}

.watch-panel {
  border-color: #d8b15f;
  background: #fff9ea;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
}
```

- [ ] **Step 4: Verify dashboard behavior**

Run: `npm test -- tests/services/dashboard.test.js`

Expected: PASS.

Run: `npm run typecheck`

Expected: PASS.

Manual check in WeChat DevTools:

1. With no profile, opening home redirects to onboarding.
2. After creating a profile, home shows tasks.
3. Tap a task and confirm the record form opens with the matching type.

- [ ] **Step 5: Commit**

```bash
git add pages/home/index.js pages/home/index.wxml pages/home/index.wxss
git commit -m "feat: show today care dashboard"
```

## Task 10: Record List And Record Form

**Files:**
- Create: `pages/records/index.js`
- Create: `pages/records/index.wxml`
- Create: `pages/records/index.wxss`
- Create: `pages/records/form.js`
- Create: `pages/records/form.wxml`
- Create: `pages/records/form.wxss`

**Interfaces:**
- Consumes: repository methods from `createCareRepository(...)`.
- Consumes: `validateCareRecordInput(...)` and `normalizeCareRecordInput(...)`.
- Produces: six record types: `feeding`, `temperatureHumidity`, `stool`, `shedding`, `weight`, `healthObservation`.

- [ ] **Step 1: Implement records list logic**

Create `pages/records/index.js`:

```js
const { createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')

const FILTERS = [
  { label: '全部', value: 'all' },
  { label: '喂食', value: 'feeding' },
  { label: '温湿度', value: 'temperatureHumidity' },
  { label: '排便', value: 'stool' },
  { label: '蜕皮', value: 'shedding' },
  { label: '体重', value: 'weight' },
  { label: '观察', value: 'healthObservation' }
]

function typeLabel(type) {
  return FILTERS.find((filter) => filter.value === type)?.label || '记录'
}

function describeRecord(record) {
  const payload = record.payload || {}
  if (record.type === 'feeding') return `${payload.foodType || '喂食'} ${payload.quantity || ''} ${payload.appetite || ''}`.trim()
  if (record.type === 'temperatureHumidity') return `温区 ${payload.warmZoneC || '-'}C · 冷区 ${payload.coolZoneC || '-'}C · 湿度 ${payload.humidityPercent || '-'}%`
  if (record.type === 'weight') return `${payload.grams}g`
  if (record.type === 'stool') return payload.status || '已记录排便观察'
  if (record.type === 'shedding') return payload.complete === 'yes' ? '蜕皮完整' : '记录了蜕皮状态'
  return payload.state || record.note || '已记录观察'
}

Page({
  data: {
    filters: FILTERS,
    activeFilter: 'all',
    records: []
  },
  onShow() {
    this.loadRecords()
  },
  loadRecords() {
    const repo = createCareRepository(createWxStorageAdapter())
    const profile = repo.getPetProfile()
    if (!profile) {
      wx.redirectTo({ url: '/pages/onboarding/index' })
      return
    }
    const records = repo.listCareRecords(profile.id).map((record) => ({
      ...record,
      label: typeLabel(record.type),
      description: describeRecord(record)
    }))
    this.setData({ records: this.filterRecords(records, this.data.activeFilter) })
    this.allRecords = records
  },
  filterRecords(records, activeFilter) {
    return activeFilter === 'all' ? records : records.filter((record) => record.type === activeFilter)
  },
  chooseFilter(event) {
    const activeFilter = event.currentTarget.dataset.value
    this.setData({
      activeFilter,
      records: this.filterRecords(this.allRecords || [], activeFilter)
    })
  },
  createRecord(event) {
    const type = event.currentTarget.dataset.type || 'feeding'
    wx.navigateTo({ url: `/pages/records/form?type=${type}` })
  }
})
```

- [ ] **Step 2: Implement records list template**

Create `pages/records/index.wxml`:

```xml
<view class="page records-page stack">
  <view class="row">
    <view class="section-title">饲养记录</view>
    <button class="primary-button add-button" bindtap="createRecord" data-type="feeding">新增</button>
  </view>

  <view class="chip-row">
    <view wx:for="{{filters}}" wx:key="value" class="chip {{activeFilter === item.value ? 'active' : ''}}" bindtap="chooseFilter" data-value="{{item.value}}">
      {{item.label}}
    </view>
  </view>

  <view class="quick-grid">
    <button class="secondary-button" bindtap="createRecord" data-type="feeding">喂食</button>
    <button class="secondary-button" bindtap="createRecord" data-type="temperatureHumidity">温湿度</button>
    <button class="secondary-button" bindtap="createRecord" data-type="stool">排便</button>
    <button class="secondary-button" bindtap="createRecord" data-type="shedding">蜕皮</button>
    <button class="secondary-button" bindtap="createRecord" data-type="weight">体重</button>
    <button class="secondary-button" bindtap="createRecord" data-type="healthObservation">观察</button>
  </view>

  <view class="panel stack">
    <view wx:if="{{records.length === 0}}" class="empty">还没有这类记录。</view>
    <view wx:for="{{records}}" wx:key="id" class="record-row">
      <view class="record-main">
        <view class="record-title">{{item.label}}</view>
        <view class="record-desc">{{item.description}}</view>
        <view class="record-note" wx:if="{{item.note}}">{{item.note}}</view>
      </view>
      <text class="record-date">{{item.recordedAt}}</text>
    </view>
  </view>
</view>
```

- [ ] **Step 3: Implement records list styles**

Create `pages/records/index.wxss`:

```css
.add-button {
  width: 150rpx;
  margin: 0;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
}

.record-row {
  display: flex;
  justify-content: space-between;
  gap: 24rpx;
  border-top: 1rpx solid #eee9df;
  padding-top: 22rpx;
}

.record-row:first-child {
  border-top: 0;
  padding-top: 0;
}

.record-title {
  font-size: 30rpx;
  font-weight: 700;
}

.record-desc,
.record-note,
.record-date,
.empty {
  color: #5f675f;
  font-size: 25rpx;
  line-height: 1.5;
}

.record-date {
  max-width: 220rpx;
  text-align: right;
}
```

- [ ] **Step 4: Implement record form logic**

Create `pages/records/form.js`:

```js
const { createWxStorageAdapter } = require('../../services/storage/localStorageAdapter')
const { createCareRepository } = require('../../services/storage/careRepository')
const { validateCareRecordInput, normalizeCareRecordInput } = require('../../services/recordValidation')

const TYPE_LABELS = {
  feeding: '喂食记录',
  temperatureHumidity: '温湿度记录',
  stool: '排便记录',
  shedding: '蜕皮记录',
  weight: '体重记录',
  healthObservation: '健康观察'
}

Page({
  data: {
    type: 'feeding',
    title: TYPE_LABELS.feeding
  },
  onLoad(query) {
    const type = query.type || 'feeding'
    this.setData({ type, title: TYPE_LABELS[type] || '新增记录' })
  },
  onSubmit(event) {
    const repo = createCareRepository(createWxStorageAdapter())
    const profile = repo.getPetProfile()
    if (!profile) {
      wx.redirectTo({ url: '/pages/onboarding/index' })
      return
    }

    const values = event.detail.value
    const input = {
      petId: profile.id,
      type: this.data.type,
      payload: this.buildPayload(values),
      note: values.note || ''
    }

    const validation = validateCareRecordInput(input)
    if (!validation.ok) {
      wx.showToast({ title: validation.errors[0], icon: 'none' })
      return
    }

    repo.saveCareRecord(normalizeCareRecordInput(input))
    wx.showToast({ title: '记录已保存', icon: 'success' })
    wx.navigateBack()
  },
  buildPayload(values) {
    if (this.data.type === 'feeding') {
      return { foodType: values.foodType, quantity: values.quantity, appetite: values.appetite, finished: values.finished === 'on' }
    }
    if (this.data.type === 'temperatureHumidity') {
      return { warmZoneC: values.warmZoneC, coolZoneC: values.coolZoneC, humidityPercent: values.humidityPercent }
    }
    if (this.data.type === 'stool') {
      return { status: values.status }
    }
    if (this.data.type === 'shedding') {
      return { complete: values.complete, note: values.sheddingNote }
    }
    if (this.data.type === 'weight') {
      return { grams: values.grams }
    }
    return { state: values.state, symptoms: values.symptoms }
  }
})
```

- [ ] **Step 5: Implement record form template**

Create `pages/records/form.wxml`:

```xml
<view class="page form-page stack">
  <view class="section-title">{{title}}</view>

  <form class="panel stack" bindsubmit="onSubmit">
    <block wx:if="{{type === 'feeding'}}">
      <view class="field"><text class="field-label">食物类型</text><input class="input" name="foodType" placeholder="蟋蟀、杜比亚等" /></view>
      <view class="field"><text class="field-label">数量</text><input class="input" name="quantity" placeholder="例如：3只" /></view>
      <view class="field"><text class="field-label">食欲状态</text><input class="input" name="appetite" placeholder="正常、一般、没兴趣" /></view>
      <label class="checkbox-row"><checkbox name="finished" />吃完了</label>
    </block>

    <block wx:if="{{type === 'temperatureHumidity'}}">
      <view class="field"><text class="field-label">温区温度 C</text><input class="input" name="warmZoneC" type="digit" placeholder="例如：31" /></view>
      <view class="field"><text class="field-label">冷区温度 C</text><input class="input" name="coolZoneC" type="digit" placeholder="例如：24" /></view>
      <view class="field"><text class="field-label">湿度 %</text><input class="input" name="humidityPercent" type="digit" placeholder="例如：35" /></view>
    </block>

    <block wx:if="{{type === 'stool'}}">
      <view class="field"><text class="field-label">排便状态</text><input class="input" name="status" placeholder="正常、偏干、偏软等" /></view>
    </block>

    <block wx:if="{{type === 'shedding'}}">
      <view class="field"><text class="field-label">是否完整</text><input class="input" name="complete" placeholder="yes / no / unsure" /></view>
      <view class="field"><text class="field-label">蜕皮备注</text><input class="input" name="sheddingNote" placeholder="脚趾、尾尖、眼周等" /></view>
    </block>

    <block wx:if="{{type === 'weight'}}">
      <view class="field"><text class="field-label">体重（克）</text><input class="input" name="grams" type="digit" placeholder="例如：42" /></view>
    </block>

    <block wx:if="{{type === 'healthObservation'}}">
      <view class="field"><text class="field-label">精神状态</text><input class="input" name="state" placeholder="正常、躲藏、反应慢等" /></view>
      <view class="field"><text class="field-label">异常现象</text><input class="input" name="symptoms" placeholder="只记录现象，不做诊断" /></view>
    </block>

    <view class="field">
      <text class="field-label">备注</text>
      <textarea class="textarea" name="note" placeholder="可选" />
    </view>

    <button class="primary-button" form-type="submit">保存记录</button>
  </form>
</view>
```

- [ ] **Step 6: Implement record form styles**

Create `pages/records/form.wxss`:

```css
.checkbox-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  color: #4f5a52;
  font-size: 28rpx;
}
```

- [ ] **Step 7: Verify record flow**

Run: `npm test -- tests/services/recordValidation.test.js tests/services/storage.test.js`

Expected: PASS.

Run: `npm run typecheck`

Expected: PASS.

Manual check in WeChat DevTools:

1. Create one feeding record.
2. Create one temperature/humidity record.
3. Return to “记录” and confirm both records appear.
4. Return to home and confirm today temperature/humidity task disappears after the record is saved.

- [ ] **Step 8: Commit**

```bash
git add pages/records/index.js pages/records/index.wxml pages/records/index.wxss pages/records/form.js pages/records/form.wxml pages/records/form.wxss
git commit -m "feat: add care records"
```

## Task 11: Knowledge Pages

**Files:**
- Create: `pages/knowledge/index.js`
- Create: `pages/knowledge/index.wxml`
- Create: `pages/knowledge/index.wxss`
- Create: `pages/knowledge/detail.js`
- Create: `pages/knowledge/detail.wxml`
- Create: `pages/knowledge/detail.wxss`

**Interfaces:**
- Consumes: `KNOWLEDGE_CARDS`, `KNOWLEDGE_SOURCES`, `getKnowledgeCardById`.
- Produces: browsable knowledge cards and detail pages with source labels.

- [ ] **Step 1: Implement knowledge index logic**

Create `pages/knowledge/index.js`:

```js
const { KNOWLEDGE_CARDS } = require('../../data/knowledgeCards')

const CATEGORY_LABELS = {
  feeding: '喂食',
  humidityTemperature: '温湿度',
  shedding: '蜕皮',
  stool: '排便',
  weight: '体重',
  healthObservation: '观察'
}

Page({
  data: {
    cards: KNOWLEDGE_CARDS.map((card) => ({ ...card, categoryLabel: CATEGORY_LABELS[card.category] }))
  },
  openCard(event) {
    wx.navigateTo({ url: `/pages/knowledge/detail?id=${event.currentTarget.dataset.id}` })
  }
})
```

- [ ] **Step 2: Implement knowledge index template**

Create `pages/knowledge/index.wxml`:

```xml
<view class="page knowledge-page stack">
  <view class="section-title">知识卡</view>
  <view wx:for="{{cards}}" wx:key="id" class="panel card-row" bindtap="openCard" data-id="{{item.id}}">
    <view class="row">
      <view class="card-title">{{item.title}}</view>
      <text class="badge">{{item.categoryLabel}}</text>
    </view>
    <view class="card-summary">{{item.summary}}</view>
  </view>
</view>
```

- [ ] **Step 3: Implement knowledge index styles**

Create `pages/knowledge/index.wxss`:

```css
.card-row {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.card-title {
  font-size: 31rpx;
  font-weight: 700;
}

.card-summary {
  color: #5f675f;
  font-size: 27rpx;
  line-height: 1.55;
}

.badge {
  border-radius: 999rpx;
  background: #e7f2ed;
  padding: 8rpx 18rpx;
  color: #1f7a5a;
  font-size: 24rpx;
  font-weight: 700;
}
```

- [ ] **Step 4: Implement knowledge detail logic**

Create `pages/knowledge/detail.js`:

```js
const { KNOWLEDGE_SOURCES, getKnowledgeCardById } = require('../../data/knowledgeCards')

Page({
  data: {
    card: null,
    references: []
  },
  onLoad(query) {
    const card = getKnowledgeCardById(query.id)
    if (!card) {
      wx.showToast({ title: '知识卡不存在', icon: 'none' })
      wx.navigateBack()
      return
    }
    this.setData({
      card,
      references: card.references.map((id) => KNOWLEDGE_SOURCES[id]).filter(Boolean)
    })
  }
})
```

- [ ] **Step 5: Implement knowledge detail template**

Create `pages/knowledge/detail.wxml`:

```xml
<view class="page knowledge-detail-page stack" wx:if="{{card}}">
  <view class="panel stack">
    <view class="detail-title">{{card.title}}</view>
    <view class="summary">{{card.summary}}</view>
  </view>

  <view class="panel stack">
    <view class="section-title small">为什么</view>
    <view class="body">{{card.why}}</view>
  </view>

  <view class="panel stack">
    <view class="section-title small">怎么做</view>
    <view class="body">{{card.howTo}}</view>
  </view>

  <view class="panel stack">
    <view class="section-title small">什么时候需要重视</view>
    <view class="body">{{card.whenToWatch}}</view>
  </view>

  <view class="panel stack">
    <view class="section-title small">内容来源</view>
    <view wx:for="{{references}}" wx:key="id" class="reference-row">
      <view>{{item.title}}</view>
      <view class="reference-url">{{item.url}}</view>
    </view>
  </view>
</view>
```

- [ ] **Step 6: Implement knowledge detail styles**

Create `pages/knowledge/detail.wxss`:

```css
.detail-title {
  font-size: 42rpx;
  font-weight: 800;
  line-height: 1.2;
}

.summary,
.body,
.reference-row {
  color: #4f5a52;
  font-size: 28rpx;
  line-height: 1.6;
}

.small {
  font-size: 30rpx;
}

.reference-url {
  margin-top: 6rpx;
  color: #1f7a5a;
  font-size: 24rpx;
  word-break: break-all;
}
```

- [ ] **Step 7: Verify knowledge flow**

Run: `npm test -- tests/services/knowledgeCards.test.js`

Expected: PASS.

Run: `npm run typecheck`

Expected: PASS.

Manual check in WeChat DevTools:

1. Open “知识”.
2. Tap each card and confirm the detail page shows summary, why, how-to, watch notes, and source labels.
3. Tap a home task recommendation and confirm it opens the matching detail card.

- [ ] **Step 8: Commit**

```bash
git add pages/knowledge/index.js pages/knowledge/index.wxml pages/knowledge/index.wxss pages/knowledge/detail.js pages/knowledge/detail.wxml pages/knowledge/detail.wxss
git commit -m "feat: add care knowledge cards"
```

## Task 12: Final Verification And Release Notes

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: every page and service from Tasks 1-11.
- Produces: verified MVP with documented local run steps and known first-version boundaries.

- [ ] **Step 1: Run the full unit suite**

Run: `npm test`

Expected: PASS with all service and harness tests passing.

- [ ] **Step 2: Run typecheck**

Run: `npm run typecheck`

Expected: PASS with no TypeScript errors.

- [ ] **Step 3: Open in WeChat DevTools**

Run: `npm run devtools:open`

Expected: WeChat DevTools opens the project. If the CLI requests login, run `npm run devtools:login`, scan the QR code, then run `npm run devtools:open` again.

- [ ] **Step 4: Complete the manual acceptance path**

Manual checks:

1. Fresh local data opens onboarding before home.
2. Creating a profile opens the home tab.
3. Home shows today tasks.
4. Saving a temperature/humidity record removes the temperature/humidity task for today.
5. Saving feeding, stool, shedding, weight, and health observation records makes them appear in “记录”.
6. A long feeding gap, two out-of-range temperature/humidity records, and a 10% weight drop each create a gentle hint.
7. Every hint and task recommendation opens a knowledge card.
8. “我的” shows local data status and does not imply cross-device sync.
9. App copy does not contain “确诊”, “治疗方案”, or “疾病判断”.

- [ ] **Step 5: Update README**

Modify `README.md` to include:

````markdown
## 第一版功能

- 创建一只豹纹守宫档案
- 今日照护任务
- 喂食、温湿度、排便、蜕皮、体重、健康观察记录
- 基于记录生成温和观察提示
- 轻量知识卡和内容来源
- 本地存储，不提供跨设备同步

## 本地验证

```bash
npm test
npm run typecheck
npm run devtools:open
```

## 第一版边界

本小程序是新手饲养陪伴工具，不提供兽医诊断、疾病判断或治疗建议。记录和提示用于帮助用户观察趋势，必要时应咨询有爬宠经验的专业人士。
````

- [ ] **Step 6: Search for prohibited wording**

Run: `rg -n "确诊|治疗方案|疾病判断|跨设备同步|已支持云同步|已支持订阅消息" app.js app.json app.wxss pages services data README.md`

Expected: Matches are allowed only when they are explicit limitation statements, such as “不提供跨设备同步” or “不提供兽医诊断、疾病判断或治疗建议”. There must be no copy that claims cloud sync, subscription messages, diagnosis, disease judgment, or treatment support.

- [ ] **Step 7: Commit**

```bash
git add README.md
git commit -m "docs: document care app mvp"
```

- [ ] **Step 8: Final commit check**

Run: `git status --short`

Expected: no output.

Run: `git log --oneline -5`

Expected: shows the latest task commits.
