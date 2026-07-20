# Knowledge Base V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the mini program knowledge area from flat cards into a local structured knowledge base with topics, snippets, source metadata, homepage snippet recommendations, and local search.

**Architecture:** Keep the knowledge base local and deterministic. `data/knowledgeCards.js` owns static content and compatibility exports, `services/knowledgeSearch.js` owns pure retrieval and recommendation functions, `services/dashboard.js` consumes snippet recommendations, and pages render service output without embedding recommendation rules.

**Tech Stack:** Native WeChat Mini Program WXML/WXSS/JS, CommonJS modules, existing local test harness in `tests/run-unit-tests.js`, TypeScript checking through `tsconfig.checkjs.json`.

## Global Constraints

- Knowledge base v1 does not connect to a large language model.
- Knowledge base v1 does not use a vector database.
- Knowledge base v1 does not add a cloud content management backend.
- Knowledge base v1 does not add user-generated content.
- Knowledge base v1 does not provide medical diagnosis, disease judgment, treatment plans, or medication advice.
- Every snippet must have at least one source and an explicit safety boundary.
- Preserve backward compatibility for existing `KnowledgeCard` consumers during migration.
- Keep all knowledge recommendation and search logic in pure services, not page files.
- Keep wording gentle: use observation and care language, avoid alarmist or diagnostic copy.

---

## File Structure

- Modify: `types/core.d.ts`
  - Add `KnowledgeTopic`, `KnowledgeSnippet`, expanded `KnowledgeSource`, `RecommendedKnowledgeSnippet`, and `KnowledgeSearchResult` types.
- Modify: `data/knowledgeCards.js`
  - Add `KNOWLEDGE_TOPICS`, `KNOWLEDGE_SNIPPETS`, expanded `KNOWLEDGE_SOURCES`, and compatibility exports for `KNOWLEDGE_CARDS` plus `getKnowledgeCardById`.
- Create: `services/knowledgeSearch.js`
  - Pure read/search/recommend helpers over topics and snippets.
- Modify: `services/dashboard.js`
  - Add `recommendedKnowledgeSnippets` while keeping `recommendedKnowledgeCards`.
- Modify: `pages/home/index.js`
  - Load snippets and pass them into the dashboard.
- Modify: `pages/home/index.wxml`
  - Render snippet recommendations and navigate to topic detail by snippet.
- Modify: `pages/knowledge/index.js`
  - Render beginner topics, category filters, and local search.
- Modify: `pages/knowledge/index.wxml`
  - Replace flat card list with knowledge map sections.
- Modify: `pages/knowledge/index.wxss`
  - Add compact search, category, topic, and result styles using existing visual language.
- Modify: `pages/knowledge/detail.js`
  - Load a topic by `topicId`, `snippetId`, or old card `id`.
- Modify: `pages/knowledge/detail.wxml`
  - Render topic summary and multiple snippets.
- Modify: `pages/knowledge/detail.wxss`
  - Add snippet detail styles.
- Modify: `tests/services/knowledgeCards.test.js`
  - Replace card-only tests with data integrity and compatibility tests.
- Create: `tests/services/knowledgeSearch.test.js`
  - Add search, retrieval, and recommendation tests.
- Modify: `tests/services/dashboard.test.js`
  - Assert snippet recommendations are returned by dashboard output.
- Create: `tests/pages/knowledge-page.test.js`
  - Add page-level tests for knowledge index and detail behavior using the inline page harness defined in Task 4.

---

### Task 1: Add Structured Knowledge Data With Compatibility Exports

**Files:**
- Modify: `types/core.d.ts`
- Modify: `data/knowledgeCards.js`
- Modify: `tests/services/knowledgeCards.test.js`

**Interfaces:**
- Produces: `KNOWLEDGE_TOPICS: KnowledgeTopic[]`
- Produces: `KNOWLEDGE_SNIPPETS: KnowledgeSnippet[]`
- Produces: `KNOWLEDGE_SOURCES: Record<string, KnowledgeSource>`
- Produces: `KNOWLEDGE_CARD_TOPIC_MAP: Record<string, string>`
- Produces: `getKnowledgeTopicById(id: string): KnowledgeTopic | undefined`
- Produces: `getKnowledgeSnippetById(id: string): KnowledgeSnippet | undefined`
- Preserves: `KNOWLEDGE_CARDS: KnowledgeCard[]`
- Preserves: `getKnowledgeCardById(id: string): KnowledgeCard | undefined`

- [ ] **Step 1: Write the failing data integrity tests**

Replace `tests/services/knowledgeCards.test.js` with:

```js
const { assert, test } = require('../assert')
const {
  KNOWLEDGE_CARDS,
  KNOWLEDGE_CARD_TOPIC_MAP,
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_SOURCES,
  KNOWLEDGE_TOPICS,
  getKnowledgeCardById,
  getKnowledgeSnippetById,
  getKnowledgeTopicById
} = require('../../data/knowledgeCards')

module.exports = [
  test('knowledge topics cover the first structured knowledge set', () => {
    const topicIds = KNOWLEDGE_TOPICS.map((topic) => topic.id).sort()
    assert.deepEqual(topicIds, [
      'arrival-adjustment',
      'environment-setup',
      'feeding-rhythm',
      'food-refusal-watch',
      'help-boundary',
      'humidity-temperature',
      'new-keeper-mistakes',
      'shedding-humid-hide',
      'stool-observation',
      'weight-trend'
    ])
  }),
  test('each topic references existing snippets and sources', () => {
    for (const topic of KNOWLEDGE_TOPICS) {
      assert.ok(topic.title, `${topic.id} should have title`)
      assert.ok(topic.summary, `${topic.id} should have summary`)
      assert.ok(Number.isFinite(topic.beginnerPriority), `${topic.id} should have beginner priority`)
      assert.ok(topic.snippetIds.length > 0, `${topic.id} should reference snippets`)
      for (const snippetId of topic.snippetIds) {
        assert.ok(getKnowledgeSnippetById(snippetId), `${topic.id} should reference existing snippet ${snippetId}`)
      }
      for (const sourceId of topic.sourceIds) {
        assert.ok(KNOWLEDGE_SOURCES[sourceId], `${topic.id} should reference existing source ${sourceId}`)
      }
    }
  }),
  test('each snippet has source and safety metadata', () => {
    for (const snippet of KNOWLEDGE_SNIPPETS) {
      assert.ok(getKnowledgeTopicById(snippet.topicId), `${snippet.id} should reference existing topic`)
      assert.ok(snippet.title, `${snippet.id} should have title`)
      assert.ok(snippet.question, `${snippet.id} should have question`)
      assert.ok(snippet.shortAnswer, `${snippet.id} should have short answer`)
      assert.ok(snippet.howTo, `${snippet.id} should have howTo`)
      assert.ok(snippet.watchFor, `${snippet.id} should have watchFor`)
      assert.ok(snippet.seekHelpWhen, `${snippet.id} should have seekHelpWhen`)
      assert.ok(snippet.sourceIds.length > 0, `${snippet.id} should have sources`)
      assert.ok(snippet.prohibitedClaims.includes('确诊'), `${snippet.id} should prohibit diagnosis claims`)
      assert.ok(snippet.prohibitedClaims.includes('治疗方案'), `${snippet.id} should prohibit treatment claims`)
      assert.ok(snippet.prohibitedClaims.includes('用药建议'), `${snippet.id} should prohibit medication claims`)
      for (const sourceId of snippet.sourceIds) {
        assert.ok(KNOWLEDGE_SOURCES[sourceId], `${snippet.id} should reference existing source ${sourceId}`)
      }
    }
  }),
  test('legacy knowledge cards remain available', () => {
    const categories = KNOWLEDGE_CARDS.map((card) => card.category).sort()
    assert.deepEqual(categories, ['feeding', 'healthObservation', 'humidityTemperature', 'shedding', 'stool', 'weight'])
    assert.equal(getKnowledgeCardById('feeding-basics').title, '喂食节奏')
    assert.equal(KNOWLEDGE_CARD_TOPIC_MAP['feeding-basics'], 'feeding-rhythm')
  })
]
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `npm test -- tests/services/knowledgeCards.test.js`

Expected: FAIL with missing `KNOWLEDGE_TOPICS`, `KNOWLEDGE_SNIPPETS`, `KNOWLEDGE_CARD_TOPIC_MAP`, or lookup exports.

- [ ] **Step 3: Add the new types**

Append these interfaces after `KnowledgeSource` in `types/core.d.ts`, and expand `KnowledgeSource` with optional metadata:

```ts
export interface KnowledgeSource {
  id: string
  title: string
  url: string
  publisher?: string
  accessedAt?: string
  notes?: string
}

export interface KnowledgeTopic {
  id: string
  title: string
  category: string
  summary: string
  beginnerPriority: number
  relatedRecordTypes: RecordType[]
  relatedRuleTypes: string[]
  snippetIds: string[]
  sourceIds: string[]
}

export interface KnowledgeSnippet {
  id: string
  topicId: string
  title: string
  question: string
  shortAnswer: string
  why: string
  howTo: string
  watchFor: string
  seekHelpWhen: string
  notMedicalAdvice: boolean
  keywords: string[]
  relatedRecordTypes: RecordType[]
  relatedTaskTypes: string[]
  relatedRiskHintTypes: string[]
  sourceIds: string[]
  prohibitedClaims: string[]
}

export interface RecommendedKnowledgeSnippet extends KnowledgeSnippet {
  topicTitle: string
  reason: string
}

export interface KnowledgeSearchResult {
  topic: KnowledgeTopic
  snippet: KnowledgeSnippet
  score: number
  matchedFields: string[]
}
```

Ensure the old three-field `KnowledgeSource` declaration is replaced, not duplicated.

- [ ] **Step 4: Replace knowledge data with structured topics and snippets**

Modify `data/knowledgeCards.js` so it exports structured data and keeps old card exports. Use this module shape:

```js
/** @typedef {import('../types/core').KnowledgeCard} KnowledgeCard */
/** @typedef {import('../types/core').KnowledgeSnippet} KnowledgeSnippet */
/** @typedef {import('../types/core').KnowledgeSource} KnowledgeSource */
/** @typedef {import('../types/core').KnowledgeTopic} KnowledgeTopic */

const SAFETY_PROHIBITED_CLAIMS = ['确诊', '治疗方案', '用药建议']

/** @type {Record<string, KnowledgeSource>} */
const KNOWLEDGE_SOURCES = {
  'rspca-leopard-gecko-care': {
    id: 'rspca-leopard-gecko-care',
    title: 'RSPCA leopard gecko care guidance',
    url: 'https://www.rspca.org.uk/adviceandwelfare/pets/other/leopardgecko',
    publisher: 'RSPCA',
    accessedAt: '2026-07-20',
    notes: 'General leopard gecko care guidance.'
  },
  'reptifiles-leopard-gecko-care': {
    id: 'reptifiles-leopard-gecko-care',
    title: 'ReptiFiles leopard gecko care sheet',
    url: 'https://reptifiles.com/leopard-gecko-care/',
    publisher: 'ReptiFiles',
    accessedAt: '2026-07-20',
    notes: 'Detailed leopard gecko husbandry care sheet.'
  },
  'vca-leopard-gecko-care': {
    id: 'vca-leopard-gecko-care',
    title: 'VCA leopard gecko care overview',
    url: 'https://vcahospitals.com/know-your-pet/leopard-geckos-care-and-feeding',
    publisher: 'VCA Animal Hospitals',
    accessedAt: '2026-07-20',
    notes: 'Veterinary overview for leopard gecko care and feeding.'
  }
}

/** @type {KnowledgeSnippet[]} */
const KNOWLEDGE_SNIPPETS = [
  {
    id: 'arrival-first-week-calm',
    topicId: 'arrival-adjustment',
    title: '刚到家前几天怎么减少打扰',
    question: '刚到家前几天应该怎么照顾？',
    shortAnswer: '刚到家先让环境稳定下来，减少上手和频繁打扰。',
    why: '环境变化会让守宫需要适应时间，稳定的温度、躲避和安静环境能帮助它慢慢进入节奏。',
    howTo: '确认温区、冷区、躲避和饮水后，前几天以观察为主，记录食欲、精神状态和排便，不急着频繁互动。',
    watchFor: '如果同时出现持续拒食、明显精神差、快速消瘦或其他异常，要比单纯躲藏更重视。',
    seekHelpWhen: '持续恶化、快速消瘦或出现明显异常时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['到家', '适应', '躲藏', '不吃', '新环境', '减少打扰'],
    relatedRecordTypes: ['feeding', 'healthObservation'],
    relatedTaskTypes: ['feeding', 'healthObservation'],
    relatedRiskHintTypes: ['feedingGap'],
    sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'food-refusal-observe-first',
    topicId: 'food-refusal-watch',
    title: '拒食时先观察什么',
    question: '守宫不吃东西时先看什么？',
    shortAnswer: '先结合到家时间、温度、精神状态和体重趋势观察，不要只凭一天食欲下结论。',
    why: '食欲会受适应期、温度、喂食节奏和个体状态影响，连续记录比单次判断更可靠。',
    howTo: '记录喂食日期、食物类型、是否吃完、精神状态和体重；同时确认温区、冷区和躲避是否稳定。',
    watchFor: '持续拒食并伴随精神差、体重下降或异常症状时，需要提高关注。',
    seekHelpWhen: '持续拒食且状态变差、体重明显下降或出现受伤肿胀等异常时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['拒食', '不吃', '食欲', '喂食', '体重下降', '精神差'],
    relatedRecordTypes: ['feeding', 'weight', 'healthObservation'],
    relatedTaskTypes: ['feeding', 'weight', 'healthObservation'],
    relatedRiskHintTypes: ['feedingGap', 'weightDropWatch'],
    sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'feeding-age-rhythm',
    topicId: 'feeding-rhythm',
    title: '按年龄阶段安排喂食',
    question: '豹纹守宫多久喂一次？',
    shortAnswer: '喂食节奏要结合年龄阶段和个体状态，幼体通常更频繁，成体可以拉开间隔。',
    why: '不同阶段的生长和代谢节奏不同，固定记录能帮助你判断自己的守宫是否适应当前节奏。',
    howTo: '每次记录食物类型、数量、食欲和是否吃完；不要只记“喂了”，也要看后续精神、排便和体重。',
    watchFor: '连续多次明显不吃、精神状态变差或体重持续下降时，需要继续观察趋势。',
    seekHelpWhen: '拒食持续并伴随精神差、体重下降或异常症状时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['喂食', '年龄', '幼体', '成体', '食欲', '频率'],
    relatedRecordTypes: ['feeding'],
    relatedTaskTypes: ['feeding'],
    relatedRiskHintTypes: ['feedingGap'],
    sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'temperature-gradient-recording',
    topicId: 'humidity-temperature',
    title: '分别记录温区和冷区',
    question: '为什么要分别记录温区和冷区？',
    shortAnswer: '分别记录温区和冷区能帮助判断环境是否形成温度梯度。',
    why: '豹纹守宫需要在不同温度区域之间移动，只有一个温度数字很难说明整体环境是否合适。',
    howTo: '记录温区、冷区和环境湿度；如果连续偏离建议范围，先检查温湿度计位置、加热设备和垫材。',
    watchFor: '连续偏离时不要只看单次数字，应结合设备位置和后续记录判断趋势。',
    seekHelpWhen: '温湿度持续异常且同时出现拒食、精神差、蜕皮异常等情况时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['温区', '冷区', '温度梯度', '湿度', '温湿度计', '环境'],
    relatedRecordTypes: ['temperatureHumidity'],
    relatedTaskTypes: ['temperatureHumidity'],
    relatedRiskHintTypes: ['temperatureHumidityWatch'],
    sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'humid-hide-shedding-watch',
    topicId: 'shedding-humid-hide',
    title: '湿躲避和蜕皮观察',
    question: '湿躲避为什么重要？',
    shortAnswer: '湿躲避能帮助守宫在需要时获得更高湿度，尤其和蜕皮观察有关。',
    why: '蜕皮状态会受环境布置、湿度和个体状态影响，脚趾、尾尖和眼周需要特别观察。',
    howTo: '准备湿躲避并保持清洁；发现蜕皮后记录是否完整，重点看脚趾、尾尖和眼周。',
    watchFor: '反复蜕皮不完整、局部残留明显或状态变差时，需要继续观察。',
    seekHelpWhen: '残留明显、局部异常或精神状态变差时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['湿躲避', '蜕皮', '脚趾', '尾尖', '眼周', '湿度'],
    relatedRecordTypes: ['shedding', 'temperatureHumidity'],
    relatedTaskTypes: ['shedding', 'temperatureHumidity'],
    relatedRiskHintTypes: ['temperatureHumidityWatch'],
    sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'stool-and-feeding-context',
    topicId: 'stool-observation',
    title: '排便要和喂食一起看',
    question: '排便记录怎么看？',
    shortAnswer: '排便节奏要和喂食、温度、适应期一起看，不用过度解读单次变化。',
    why: '排便会受喂食量、温度、适应期和个体差异影响，连续记录更有参考价值。',
    howTo: '看到排便就记录日期和大致状态，必要时补充备注；和喂食记录放在一起看。',
    watchFor: '长时间没有排便且同时拒食、精神差或腹部异常时，需要更谨慎观察。',
    seekHelpWhen: '长时间无排便并伴随精神差、拒食或腹部异常时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['排便', '便便', '喂食', '温度', '适应期', '腹部'],
    relatedRecordTypes: ['stool', 'feeding'],
    relatedTaskTypes: ['stool', 'feeding'],
    relatedRiskHintTypes: [],
    sourceIds: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'weight-trend-not-single-number',
    topicId: 'weight-trend',
    title: '看体重趋势，不看单次数字',
    question: '多久称一次体重比较合适？',
    shortAnswer: '固定频率称重，看趋势比看单次数字更有用。',
    why: '单次读数会受称重时间、状态和误差影响，连续趋势更能帮助发现长期变化。',
    howTo: '尽量在相似时间、相似状态下称重并记录克数；不要为了追数字每天频繁打扰。',
    watchFor: '和上次记录相比下降明显，或连续下降时，需要结合食欲和精神状态继续观察。',
    seekHelpWhen: '体重明显下降且伴随拒食、精神差或其他异常时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['体重', '称重', '趋势', '下降', '克数', '食欲'],
    relatedRecordTypes: ['weight'],
    relatedTaskTypes: ['weight'],
    relatedRiskHintTypes: ['weightDropWatch'],
    sourceIds: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'environment-basic-layout',
    topicId: 'environment-setup',
    title: '新手先确认基础环境',
    question: '环境布置先看哪几项？',
    shortAnswer: '新手先确认温度梯度、躲避、饮水和湿躲避这些基础项。',
    why: '稳定环境是喂食、蜕皮和日常状态观察的基础，复杂装饰不如基础条件可靠。',
    howTo: '确认温区、冷区、至少一个躲避、清洁饮水和湿躲避；记录温湿度帮助复盘。',
    watchFor: '环境频繁变化、温湿度连续偏离或守宫长期无法安心躲藏时，需要调整观察。',
    seekHelpWhen: '环境调整后仍持续拒食、精神差或出现明显异常时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['环境', '布置', '温度梯度', '躲避', '饮水', '湿躲避'],
    relatedRecordTypes: ['temperatureHumidity', 'healthObservation'],
    relatedTaskTypes: ['temperatureHumidity', 'healthObservation'],
    relatedRiskHintTypes: ['temperatureHumidityWatch'],
    sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'beginner-mistakes-overhandling',
    topicId: 'new-keeper-mistakes',
    title: '新手常见误区：频繁打扰',
    question: '新手最容易忽略什么？',
    shortAnswer: '刚开始最容易频繁打扰或频繁调整环境，反而不利于稳定观察。',
    why: '新手很想确认状态，但守宫需要稳定环境和固定节奏，频繁变化会让记录更难判断。',
    howTo: '先建立固定记录节奏：喂食、温湿度、体重和观察；每次只调整一个变量，方便复盘。',
    watchFor: '如果调整很多东西后状态仍不稳定，要回到记录里看变化，而不是继续频繁改动。',
    seekHelpWhen: '出现明显异常、持续恶化或你无法判断严重程度时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['新手', '误区', '打扰', '上手', '调整环境', '观察'],
    relatedRecordTypes: ['healthObservation'],
    relatedTaskTypes: ['healthObservation'],
    relatedRiskHintTypes: [],
    sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'seek-help-boundary',
    topicId: 'help-boundary',
    title: '什么时候需要咨询专业人士',
    question: '什么时候不能只靠自己观察？',
    shortAnswer: '持续恶化、明显受伤、快速消瘦或多个异常同时出现时，不要只依赖小程序。',
    why: '小程序只能帮助记录和整理观察，不能替代面对面的专业判断。',
    howTo: '准备最近的喂食、温湿度、体重、排便、蜕皮和异常观察记录，咨询有爬宠经验的专业人士。',
    watchFor: '持续拒食、精神明显变差、快速体重下降、受伤、异常肿胀或行动明显异常都需要更谨慎。',
    seekHelpWhen: '出现持续恶化、受伤、明显消瘦、精神很差或你无法判断严重程度时，建议咨询有爬宠经验的专业人士。',
    notMedicalAdvice: true,
    keywords: ['咨询', '专业人士', '异常', '受伤', '消瘦', '精神差'],
    relatedRecordTypes: ['feeding', 'temperatureHumidity', 'weight', 'stool', 'shedding', 'healthObservation'],
    relatedTaskTypes: ['healthObservation'],
    relatedRiskHintTypes: ['feedingGap', 'temperatureHumidityWatch', 'weightDropWatch'],
    sourceIds: ['vca-leopard-gecko-care', 'rspca-leopard-gecko-care'],
    prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  }
]

/** @type {KnowledgeTopic[]} */
const KNOWLEDGE_TOPICS = [
  {
    id: 'arrival-adjustment',
    title: '到家适应',
    category: 'healthObservation',
    summary: '刚到家先稳定环境、减少打扰，记录食欲和精神状态。',
    beginnerPriority: 1,
    relatedRecordTypes: ['feeding', 'healthObservation'],
    relatedRuleTypes: ['arrivalWatch'],
    snippetIds: ['arrival-first-week-calm'],
    sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care']
  },
  {
    id: 'food-refusal-watch',
    title: '拒食观察',
    category: 'feeding',
    summary: '拒食先结合适应期、温度、精神状态和体重趋势看。',
    beginnerPriority: 2,
    relatedRecordTypes: ['feeding', 'weight', 'healthObservation'],
    relatedRuleTypes: ['feedingGap', 'weightDropWatch'],
    snippetIds: ['food-refusal-observe-first'],
    sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care']
  },
  {
    id: 'feeding-rhythm',
    title: '喂食节奏',
    category: 'feeding',
    summary: '按年龄阶段安排喂食，记录食物、数量和食欲。',
    beginnerPriority: 3,
    relatedRecordTypes: ['feeding'],
    relatedRuleTypes: ['feedingIntervalDays'],
    snippetIds: ['feeding-age-rhythm'],
    sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care']
  },
  {
    id: 'humidity-temperature',
    title: '温湿度',
    category: 'humidityTemperature',
    summary: '分别记录温区、冷区和环境湿度，优先看连续趋势。',
    beginnerPriority: 4,
    relatedRecordTypes: ['temperatureHumidity'],
    relatedRuleTypes: ['temperatureRange', 'humidityRange'],
    snippetIds: ['temperature-gradient-recording'],
    sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'shedding-humid-hide',
    title: '湿躲避和蜕皮',
    category: 'shedding',
    summary: '准备湿躲避，蜕皮时重点观察脚趾、尾尖和眼周。',
    beginnerPriority: 5,
    relatedRecordTypes: ['shedding', 'temperatureHumidity'],
    relatedRuleTypes: ['sheddingObservationEnabled', 'humidityRange'],
    snippetIds: ['humid-hide-shedding-watch'],
    sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'stool-observation',
    title: '排便观察',
    category: 'stool',
    summary: '排便要和喂食、温度、适应期一起看。',
    beginnerPriority: 6,
    relatedRecordTypes: ['stool', 'feeding'],
    relatedRuleTypes: ['stoolObservationEnabled'],
    snippetIds: ['stool-and-feeding-context'],
    sourceIds: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'weight-trend',
    title: '体重趋势',
    category: 'weight',
    summary: '固定频率称重，看趋势，不用每天称。',
    beginnerPriority: 7,
    relatedRecordTypes: ['weight'],
    relatedRuleTypes: ['weightCheckIntervalDays', 'weightDropWatchPercent'],
    snippetIds: ['weight-trend-not-single-number'],
    sourceIds: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'environment-setup',
    title: '环境布置',
    category: 'environment',
    summary: '先确认温度梯度、躲避、饮水和湿躲避。',
    beginnerPriority: 8,
    relatedRecordTypes: ['temperatureHumidity', 'healthObservation'],
    relatedRuleTypes: ['temperatureRange', 'humidityRange'],
    snippetIds: ['environment-basic-layout'],
    sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care']
  },
  {
    id: 'new-keeper-mistakes',
    title: '新手常见误区',
    category: 'healthObservation',
    summary: '先建立稳定记录节奏，避免频繁打扰和频繁调整。',
    beginnerPriority: 9,
    relatedRecordTypes: ['healthObservation'],
    relatedRuleTypes: [],
    snippetIds: ['beginner-mistakes-overhandling'],
    sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care']
  },
  {
    id: 'help-boundary',
    title: '什么时候需要咨询专业人士',
    category: 'healthObservation',
    summary: '小程序帮助记录和观察，但不能替代专业判断。',
    beginnerPriority: 10,
    relatedRecordTypes: ['feeding', 'temperatureHumidity', 'weight', 'stool', 'shedding', 'healthObservation'],
    relatedRuleTypes: ['feedingGap', 'temperatureHumidityWatch', 'weightDropWatch'],
    snippetIds: ['seek-help-boundary'],
    sourceIds: ['vca-leopard-gecko-care', 'rspca-leopard-gecko-care']
  }
]

const KNOWLEDGE_CARD_TOPIC_MAP = {
  'feeding-basics': 'feeding-rhythm',
  'humidity-temperature-basics': 'humidity-temperature',
  'shedding-basics': 'shedding-humid-hide',
  'stool-basics': 'stool-observation',
  'weight-watch': 'weight-trend',
  'health-observation-basics': 'help-boundary'
}
```

Keep the old `KNOWLEDGE_CARDS` array after the structured arrays. Its existing content can remain unchanged. Add these helpers and exports:

```js
/** @param {string} id */
function getKnowledgeCardById(id) {
  return KNOWLEDGE_CARDS.find((card) => card.id === id)
}

/** @param {string} id */
function getKnowledgeTopicById(id) {
  return KNOWLEDGE_TOPICS.find((topic) => topic.id === id)
}

/** @param {string} id */
function getKnowledgeSnippetById(id) {
  return KNOWLEDGE_SNIPPETS.find((snippet) => snippet.id === id)
}

module.exports = {
  KNOWLEDGE_CARDS,
  KNOWLEDGE_CARD_TOPIC_MAP,
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_SOURCES,
  KNOWLEDGE_TOPICS,
  getKnowledgeCardById,
  getKnowledgeSnippetById,
  getKnowledgeTopicById
}
```

- [ ] **Step 5: Run the focused test to verify it passes**

Run: `npm test -- tests/services/knowledgeCards.test.js`

Expected: PASS with all knowledge card tests passing.

- [ ] **Step 6: Run type checking**

Run: `npm run typecheck`

Expected: PASS with no TypeScript errors.

- [ ] **Step 7: Commit**

```bash
git add types/core.d.ts data/knowledgeCards.js tests/services/knowledgeCards.test.js
git commit -m "feat: add structured knowledge data"
```

---

### Task 2: Add Knowledge Retrieval, Search, and Recommendation Service

**Files:**
- Create: `services/knowledgeSearch.js`
- Create: `tests/services/knowledgeSearch.test.js`

**Interfaces:**
- Consumes: `KNOWLEDGE_TOPICS`, `KNOWLEDGE_SNIPPETS`, `getKnowledgeSnippetById`, `getKnowledgeTopicById`
- Produces: `listBeginnerTopics(topics?: KnowledgeTopic[]): KnowledgeTopic[]`
- Produces: `listSnippetsByTopicId(topicId: string, snippets?: KnowledgeSnippet[]): KnowledgeSnippet[]`
- Produces: `listSnippetsByRecordType(recordType: string, snippets?: KnowledgeSnippet[]): KnowledgeSnippet[]`
- Produces: `listSnippetsByRiskHintType(riskHintType: string, snippets?: KnowledgeSnippet[]): KnowledgeSnippet[]`
- Produces: `searchKnowledge(query: string, options?: { topics?: KnowledgeTopic[], snippets?: KnowledgeSnippet[] }): KnowledgeSearchResult[] | KnowledgeTopic[]`
- Produces: `recommendKnowledgeSnippets(input: { tasks?: Array<{ type?: string, relatedRecordType?: string, relatedKnowledgeCardId?: string }>, riskHints?: Array<{ type?: string, relatedKnowledgeCardId?: string }>, profile?: { createdAt?: string, arrivalDate?: string } | null, records?: Array<{ type: string, recordedAt: string }>, today?: Date | string, topics?: KnowledgeTopic[], snippets?: KnowledgeSnippet[], limit?: number }): RecommendedKnowledgeSnippet[]`

- [ ] **Step 1: Write the failing service tests**

Create `tests/services/knowledgeSearch.test.js`:

```js
const { assert, test } = require('../assert')
const {
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_TOPICS
} = require('../../data/knowledgeCards')
const {
  listBeginnerTopics,
  listSnippetsByRecordType,
  listSnippetsByRiskHintType,
  listSnippetsByTopicId,
  recommendKnowledgeSnippets,
  searchKnowledge
} = require('../../services/knowledgeSearch')

module.exports = [
  test('listBeginnerTopics orders topics by beginner priority', () => {
    const topics = listBeginnerTopics()
    assert.equal(topics[0].id, 'arrival-adjustment')
    assert.equal(topics[1].id, 'food-refusal-watch')
  }),
  test('listSnippetsByTopicId returns snippets in topic order', () => {
    const snippets = listSnippetsByTopicId('humidity-temperature')
    assert.deepEqual(snippets.map((snippet) => snippet.id), ['temperature-gradient-recording'])
  }),
  test('listSnippetsByRecordType returns related snippets', () => {
    const snippets = listSnippetsByRecordType('weight')
    assert.ok(snippets.some((snippet) => snippet.id === 'weight-trend-not-single-number'))
    assert.ok(snippets.some((snippet) => snippet.id === 'food-refusal-observe-first'))
  }),
  test('listSnippetsByRiskHintType returns related snippets', () => {
    const snippets = listSnippetsByRiskHintType('temperatureHumidityWatch')
    assert.ok(snippets.some((snippet) => snippet.id === 'temperature-gradient-recording'))
    assert.ok(snippets.some((snippet) => snippet.id === 'humid-hide-shedding-watch'))
  }),
  test('searchKnowledge ranks title and question matches before short answer matches', () => {
    const results = searchKnowledge('温区')
    assert.ok(results.length > 0)
    assert.equal(results[0].snippet.id, 'temperature-gradient-recording')
    assert.ok(results[0].matchedFields.includes('question') || results[0].matchedFields.includes('title'))
  }),
  test('searchKnowledge returns beginner topics for empty query', () => {
    const results = searchKnowledge('   ')
    assert.equal(results[0].id, 'arrival-adjustment')
    assert.equal(results[1].id, 'food-refusal-watch')
  }),
  test('recommendKnowledgeSnippets prioritizes risk hints', () => {
    const recommendations = recommendKnowledgeSnippets({
      tasks: [{ type: 'feeding', relatedRecordType: 'feeding', relatedKnowledgeCardId: 'feeding-basics' }],
      riskHints: [{ type: 'temperatureHumidityWatch', relatedKnowledgeCardId: 'humidity-temperature-basics' }],
      profile: { createdAt: '2026-07-19T00:00:00.000Z' },
      records: [],
      today: new Date('2026-07-20T08:00:00.000Z'),
      limit: 3
    })
    assert.equal(recommendations[0].id, 'temperature-gradient-recording')
    assert.equal(recommendations[0].reason, '需要留意')
  }),
  test('recommendKnowledgeSnippets recommends arrival topics during first seven days', () => {
    const recommendations = recommendKnowledgeSnippets({
      tasks: [],
      riskHints: [],
      profile: { arrivalDate: '2026-07-18' },
      records: [],
      today: new Date('2026-07-20T08:00:00.000Z'),
      limit: 2
    })
    assert.equal(recommendations[0].id, 'arrival-first-week-calm')
    assert.equal(recommendations[0].topicTitle, '到家适应')
  }),
  test('recommendKnowledgeSnippets deduplicates snippets', () => {
    const recommendations = recommendKnowledgeSnippets({
      tasks: [
        { type: 'temperatureHumidity', relatedRecordType: 'temperatureHumidity', relatedKnowledgeCardId: 'humidity-temperature-basics' },
        { type: 'temperatureHumidity', relatedRecordType: 'temperatureHumidity', relatedKnowledgeCardId: 'humidity-temperature-basics' }
      ],
      riskHints: [],
      profile: null,
      records: [],
      today: new Date('2026-07-20T08:00:00.000Z'),
      limit: 5
    })
    const ids = recommendations.map((snippet) => snippet.id)
    assert.equal(ids.filter((id) => id === 'temperature-gradient-recording').length, 1)
  }),
  test('service accepts explicit test data', () => {
    const customTopics = [{
      id: 'custom-topic',
      title: '自定义主题',
      category: 'feeding',
      summary: '自定义摘要',
      beginnerPriority: 1,
      relatedRecordTypes: ['feeding'],
      relatedRuleTypes: [],
      snippetIds: ['custom-snippet'],
      sourceIds: ['custom-source']
    }]
    const customSnippets = [{
      id: 'custom-snippet',
      topicId: 'custom-topic',
      title: '自定义片段',
      question: '自定义问题',
      shortAnswer: '自定义回答',
      why: '自定义原因',
      howTo: '自定义做法',
      watchFor: '自定义留意',
      seekHelpWhen: '自定义求助',
      notMedicalAdvice: true,
      keywords: ['自定义'],
      relatedRecordTypes: ['feeding'],
      relatedTaskTypes: ['feeding'],
      relatedRiskHintTypes: [],
      sourceIds: ['custom-source'],
      prohibitedClaims: ['确诊', '治疗方案', '用药建议']
    }]
    assert.equal(listBeginnerTopics(customTopics)[0].id, 'custom-topic')
    assert.equal(listSnippetsByTopicId('custom-topic', customSnippets)[0].id, 'custom-snippet')
    assert.equal(searchKnowledge('自定义', { topics: customTopics, snippets: customSnippets })[0].snippet.id, 'custom-snippet')
  })
]
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `npm test -- tests/services/knowledgeSearch.test.js`

Expected: FAIL because `services/knowledgeSearch.js` does not exist.

- [ ] **Step 3: Implement `services/knowledgeSearch.js`**

Create `services/knowledgeSearch.js`:

```js
const {
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_TOPICS
} = require('../data/knowledgeCards')
const { daysBetween } = require('./date')

function topicMap(topics) {
  return new Map(topics.map((topic) => [topic.id, topic]))
}

function normalizeQuery(query) {
  return String(query || '').trim().toLowerCase()
}

function includesText(value, query) {
  return String(value || '').toLowerCase().includes(query)
}

function uniqueById(items) {
  const seen = new Set()
  const result = []
  for (const item of items) {
    if (!item || seen.has(item.id)) continue
    seen.add(item.id)
    result.push(item)
  }
  return result
}

function withTopic(snippet, topics, reason) {
  const topic = topicMap(topics).get(snippet.topicId)
  return {
    ...snippet,
    topicTitle: topic ? topic.title : '',
    reason
  }
}

function listBeginnerTopics(topics = KNOWLEDGE_TOPICS) {
  return [...topics].sort((left, right) => left.beginnerPriority - right.beginnerPriority)
}

function listSnippetsByTopicId(topicId, snippets = KNOWLEDGE_SNIPPETS) {
  return snippets.filter((snippet) => snippet.topicId === topicId)
}

function listSnippetsByRecordType(recordType, snippets = KNOWLEDGE_SNIPPETS) {
  return snippets.filter((snippet) => snippet.relatedRecordTypes.includes(recordType))
}

function listSnippetsByRiskHintType(riskHintType, snippets = KNOWLEDGE_SNIPPETS) {
  return snippets.filter((snippet) => snippet.relatedRiskHintTypes.includes(riskHintType))
}

function searchKnowledge(query, options = {}) {
  const topics = options.topics || KNOWLEDGE_TOPICS
  const snippets = options.snippets || KNOWLEDGE_SNIPPETS
  const normalizedQuery = normalizeQuery(query)

  if (!normalizedQuery) {
    return listBeginnerTopics(topics)
  }

  const topicsById = topicMap(topics)
  return snippets
    .map((snippet) => {
      const topic = topicsById.get(snippet.topicId)
      if (!topic) return null

      const matches = []
      let score = 0
      if (includesText(snippet.title, normalizedQuery)) {
        matches.push('title')
        score += 40
      }
      if (includesText(snippet.question, normalizedQuery)) {
        matches.push('question')
        score += 40
      }
      if (snippet.keywords.some((keyword) => includesText(keyword, normalizedQuery))) {
        matches.push('keywords')
        score += 30
      }
      if (snippet.relatedRecordTypes.some((recordType) => includesText(recordType, normalizedQuery))) {
        matches.push('relatedRecordTypes')
        score += 20
      }
      if (includesText(topic.title, normalizedQuery) || includesText(topic.summary, normalizedQuery)) {
        matches.push('topic')
        score += 10
      }
      if (includesText(snippet.shortAnswer, normalizedQuery)) {
        matches.push('shortAnswer')
        score += 5
      }

      if (score === 0) return null
      return { topic, snippet, score, matchedFields: matches }
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score || left.topic.beginnerPriority - right.topic.beginnerPriority)
}

function isWithinFirstSevenDays(profile, today) {
  if (!profile) return false
  const baseline = profile.arrivalDate || profile.createdAt
  if (!baseline) return false
  const elapsed = daysBetween(baseline, today)
  return elapsed >= 0 && elapsed <= 6
}

function recommendKnowledgeSnippets(input = {}) {
  const tasks = input.tasks || []
  const riskHints = input.riskHints || []
  const profile = input.profile || null
  const records = input.records || []
  const today = input.today || new Date()
  const topics = input.topics || KNOWLEDGE_TOPICS
  const snippets = input.snippets || KNOWLEDGE_SNIPPETS
  const limit = Number.isFinite(Number(input.limit)) ? Number(input.limit) : 3
  const recommendations = []

  for (const hint of riskHints) {
    for (const snippet of listSnippetsByRiskHintType(hint.type, snippets)) {
      recommendations.push(withTopic(snippet, topics, '需要留意'))
    }
  }

  for (const task of tasks) {
    const taskType = task.relatedRecordType || task.type
    for (const snippet of snippets.filter((candidate) => candidate.relatedTaskTypes.includes(taskType))) {
      recommendations.push(withTopic(snippet, topics, '今日任务'))
    }
  }

  if (isWithinFirstSevenDays(profile, today)) {
    for (const snippet of listSnippetsByTopicId('arrival-adjustment', snippets)) {
      recommendations.push(withTopic(snippet, topics, '到家适应期'))
    }
    for (const snippet of listSnippetsByTopicId('environment-setup', snippets)) {
      recommendations.push(withTopic(snippet, topics, '到家适应期'))
    }
  }

  const latestRecord = [...records].sort((left, right) => new Date(right.recordedAt).getTime() - new Date(left.recordedAt).getTime())[0]
  if (latestRecord) {
    for (const snippet of listSnippetsByRecordType(latestRecord.type, snippets)) {
      recommendations.push(withTopic(snippet, topics, '最近记录'))
    }
  }

  return uniqueById(recommendations).slice(0, limit)
}

module.exports = {
  listBeginnerTopics,
  listSnippetsByRecordType,
  listSnippetsByRiskHintType,
  listSnippetsByTopicId,
  recommendKnowledgeSnippets,
  searchKnowledge
}
```

- [ ] **Step 4: Run focused tests**

Run: `npm test -- tests/services/knowledgeCards.test.js tests/services/knowledgeSearch.test.js`

Expected: PASS with all knowledge data and search tests passing.

- [ ] **Step 5: Run type checking**

Run: `npm run typecheck`

Expected: PASS with no TypeScript errors.

- [ ] **Step 6: Commit**

```bash
git add services/knowledgeSearch.js tests/services/knowledgeSearch.test.js
git commit -m "feat: add knowledge search service"
```

---

### Task 3: Add Snippet Recommendations to the Dashboard

**Files:**
- Modify: `services/dashboard.js`
- Modify: `pages/home/index.js`
- Modify: `pages/home/index.wxml`
- Modify: `tests/services/dashboard.test.js`

**Interfaces:**
- Consumes: `recommendKnowledgeSnippets(input)` from `services/knowledgeSearch.js`
- Consumes: `KNOWLEDGE_SNIPPETS` and `KNOWLEDGE_TOPICS` from `data/knowledgeCards.js`
- Produces: `buildTodayDashboard(...).recommendedKnowledgeSnippets: RecommendedKnowledgeSnippet[]`

- [ ] **Step 1: Add failing dashboard tests**

Add these cases to `tests/services/dashboard.test.js`:

```js
test('dashboard recommends knowledge snippets for risk hints before task snippets', () => {
  const profile = {
    id: 'pet-1',
    name: '阿豹',
    species: 'leopardGecko',
    lifeStage: 'adult',
    createdAt: '2026-07-01T00:00:00.000Z'
  }
  const rule = createDefaultCareRule({ petId: profile.id, lifeStage: 'adult', now: new Date('2026-07-01T00:00:00.000Z') })
  const records = [
    {
      id: 'record-1',
      petId: 'pet-1',
      type: 'temperatureHumidity',
      recordedAt: '2026-07-19T08:00:00.000Z',
      source: 'user',
      payload: { warmZoneC: 20, coolZoneC: 18, humidityPercent: 55 }
    },
    {
      id: 'record-2',
      petId: 'pet-1',
      type: 'temperatureHumidity',
      recordedAt: '2026-07-18T08:00:00.000Z',
      source: 'user',
      payload: { warmZoneC: 20, coolZoneC: 18, humidityPercent: 55 }
    }
  ]
  const dashboard = buildTodayDashboard({
    profile,
    rule,
    records,
    knowledgeCards: KNOWLEDGE_CARDS,
    knowledgeTopics: KNOWLEDGE_TOPICS,
    knowledgeSnippets: KNOWLEDGE_SNIPPETS,
    today: new Date('2026-07-20T08:00:00.000Z')
  })
  assert.equal(dashboard.recommendedKnowledgeSnippets[0].id, 'temperature-gradient-recording')
  assert.equal(dashboard.recommendedKnowledgeSnippets[0].reason, '需要留意')
})
```

Ensure the top of the file imports structured data:

```js
const {
  KNOWLEDGE_CARDS,
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_TOPICS
} = require('../../data/knowledgeCards')
```

- [ ] **Step 2: Run the focused dashboard test to verify it fails**

Run: `npm test -- tests/services/dashboard.test.js`

Expected: FAIL because `recommendedKnowledgeSnippets` is missing.

- [ ] **Step 3: Update dashboard service**

At the top of `services/dashboard.js`, add:

```js
const { recommendKnowledgeSnippets } = require('./knowledgeSearch')
```

Update the no-profile return shape in `buildTodayDashboard`:

```js
return {
  requiresProfile: true,
  profileSummary: null,
  tasks: [],
  riskHints: [],
  recommendedKnowledgeCards: [],
  recommendedKnowledgeSnippets: []
}
```

Update the function JSDoc:

```js
/**
 * @param {{profile: PetProfile | null, rule: CareRule, records?: CareRecord[], knowledgeCards?: KnowledgeCard[], knowledgeTopics?: import('../types/core').KnowledgeTopic[], knowledgeSnippets?: import('../types/core').KnowledgeSnippet[], today?: DateInput}} input
 */
```

Update the function signature:

```js
function buildTodayDashboard({
  profile,
  rule,
  records = [],
  knowledgeCards = [],
  knowledgeTopics = [],
  knowledgeSnippets = [],
  today = new Date()
}) {
```

Add `recommendedKnowledgeSnippets` to the returned dashboard:

```js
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
  recommendedKnowledgeCards: buildRecommendedKnowledgeCards(tasks, riskHints, knowledgeCards),
  recommendedKnowledgeSnippets: recommendKnowledgeSnippets({
    tasks,
    riskHints,
    profile,
    records,
    today,
    topics: knowledgeTopics,
    snippets: knowledgeSnippets
  })
}
```

- [ ] **Step 4: Update home page data loading**

Change the import in `pages/home/index.js`:

```js
const {
  KNOWLEDGE_CARDS,
  KNOWLEDGE_SNIPPETS,
  KNOWLEDGE_TOPICS
} = require('../../data/knowledgeCards')
```

Add `recommendedKnowledgeSnippets: []` to `data`.

Pass structured knowledge into `buildTodayDashboard`:

```js
const dashboard = buildTodayDashboard({
  profile,
  rule,
  records,
  knowledgeCards: KNOWLEDGE_CARDS,
  knowledgeTopics: KNOWLEDGE_TOPICS,
  knowledgeSnippets: KNOWLEDGE_SNIPPETS,
  today: new Date()
})
```

Set page data:

```js
recommendedKnowledgeSnippets: dashboard.recommendedKnowledgeSnippets,
```

Clear it in the storage error branch:

```js
recommendedKnowledgeSnippets: [],
```

Update `openKnowledge` to accept snippet IDs:

```js
openKnowledge(event) {
  const id = event.currentTarget.dataset.id
  const snippetId = event.currentTarget.dataset.snippetId
  const url = snippetId ? `/pages/knowledge/detail?snippetId=${snippetId}` : `/pages/knowledge/detail?id=${id}`
  wx.navigateTo({ url })
}
```

- [ ] **Step 5: Update home page snippet recommendation markup**

In `pages/home/index.wxml`, replace the recommendation block with snippet-first markup:

```xml
<view wx:if="{{recommendedKnowledgeSnippets.length}}" class="panel stack">
  <view class="section-title">推荐小知识</view>
  <view wx:for="{{recommendedKnowledgeSnippets}}" wx:key="id" class="knowledge-row" bindtap="openKnowledge" data-snippet-id="{{item.id}}">
    <view class="task-title">{{item.title}}</view>
    <view class="task-desc">{{item.shortAnswer}}</view>
    <view class="hint-action">{{item.reason}} · {{item.topicTitle}}</view>
  </view>
</view>

<view wx:elif="{{recommendedKnowledgeCards.length}}" class="panel stack">
  <view class="section-title">推荐知识卡</view>
  <view wx:for="{{recommendedKnowledgeCards}}" wx:key="id" class="knowledge-row" bindtap="openKnowledge" data-id="{{item.id}}">
    <view class="task-title">{{item.title}}</view>
    <view class="task-desc">{{item.summary}}</view>
  </view>
</view>
```

- [ ] **Step 6: Run focused tests and type checking**

Run: `npm test -- tests/services/dashboard.test.js tests/services/knowledgeSearch.test.js`

Expected: PASS with dashboard and search tests passing.

Run: `npm run typecheck`

Expected: PASS with no TypeScript errors.

- [ ] **Step 7: Commit**

```bash
git add services/dashboard.js pages/home/index.js pages/home/index.wxml tests/services/dashboard.test.js
git commit -m "feat: recommend knowledge snippets on dashboard"
```

---

### Task 4: Upgrade Knowledge Page to Topics, Snippets, and Search

**Files:**
- Modify: `pages/knowledge/index.js`
- Modify: `pages/knowledge/index.wxml`
- Modify: `pages/knowledge/index.wxss`
- Modify: `pages/knowledge/detail.js`
- Modify: `pages/knowledge/detail.wxml`
- Modify: `pages/knowledge/detail.wxss`
- Create: `tests/pages/knowledge-page.test.js`

**Interfaces:**
- Consumes: `KNOWLEDGE_TOPICS`, `KNOWLEDGE_SNIPPETS`, `KNOWLEDGE_SOURCES`, `KNOWLEDGE_CARD_TOPIC_MAP`
- Consumes: `listBeginnerTopics`, `listSnippetsByTopicId`, `searchKnowledge`
- Produces: Knowledge index page data `{ beginnerTopics, categories, activeCategory, topics, searchQuery, searchResults, hasSearchResults }`
- Produces: Knowledge detail page data `{ topic, snippets, selectedSnippetId, references }`

- [ ] **Step 1: Write failing page tests**

Create `tests/pages/knowledge-page.test.js` with this exact harness:

```js
const { assert, test } = require('../assert')

function loadPage(pagePath) {
  delete require.cache[require.resolve(pagePath)]
  let pageConfig
  global.Page = (config) => {
    pageConfig = {
      data: config.data || {},
      setData(update) {
        this.data = { ...this.data, ...update }
      },
      ...config
    }
  }
  global.wx = {
    navigateToCalls: [],
    navigateBackCalls: 0,
    toastCalls: [],
    navigateTo(input) {
      this.navigateToCalls.push(input)
    },
    navigateBack() {
      this.navigateBackCalls += 1
    },
    showToast(input) {
      this.toastCalls.push(input)
    }
  }
  require(pagePath)
  return pageConfig
}

module.exports = [
  test('knowledge index starts with beginner topics and all topics', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    assert.equal(page.data.beginnerTopics[0].id, 'arrival-adjustment')
    assert.ok(page.data.topics.some((topic) => topic.id === 'humidity-temperature'))
  }),
  test('knowledge index filters by category', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.chooseCategory({ currentTarget: { dataset: { value: 'feeding' } } })
    assert.equal(page.data.activeCategory, 'feeding')
    assert.ok(page.data.topics.every((topic) => topic.category === 'feeding'))
  }),
  test('knowledge index searches snippets', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.onSearchInput({ detail: { value: '温区' } })
    assert.equal(page.data.searchQuery, '温区')
    assert.ok(page.data.hasSearchResults)
    assert.equal(page.data.searchResults[0].snippet.id, 'temperature-gradient-recording')
  }),
  test('knowledge index opens topic detail', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.openTopic({ currentTarget: { dataset: { topicId: 'arrival-adjustment' } } })
    assert.equal(global.wx.navigateToCalls[0].url, '/pages/knowledge/detail?topicId=arrival-adjustment')
  }),
  test('knowledge index opens snippet detail from search result', () => {
    const page = loadPage('../../pages/knowledge/index.js')
    page.openSnippet({ currentTarget: { dataset: { snippetId: 'temperature-gradient-recording' } } })
    assert.equal(global.wx.navigateToCalls[0].url, '/pages/knowledge/detail?snippetId=temperature-gradient-recording')
  }),
  test('knowledge detail loads topic by snippet id', () => {
    const page = loadPage('../../pages/knowledge/detail.js')
    page.onLoad({ snippetId: 'temperature-gradient-recording' })
    assert.equal(page.data.topic.id, 'humidity-temperature')
    assert.equal(page.data.selectedSnippetId, 'temperature-gradient-recording')
    assert.equal(page.data.snippets[0].id, 'temperature-gradient-recording')
    assert.ok(page.data.references.length > 0)
  }),
  test('knowledge detail accepts old card id through compatibility map', () => {
    const page = loadPage('../../pages/knowledge/detail.js')
    page.onLoad({ id: 'feeding-basics' })
    assert.equal(page.data.topic.id, 'feeding-rhythm')
    assert.ok(page.data.snippets.some((snippet) => snippet.id === 'feeding-age-rhythm'))
  })
]
```

- [ ] **Step 2: Run page tests to verify they fail**

Run: `npm test -- tests/pages/knowledge-page.test.js`

Expected: FAIL because the pages still use flat cards.

- [ ] **Step 3: Update knowledge index logic**

Replace `pages/knowledge/index.js` with:

```js
const { KNOWLEDGE_TOPICS } = require('../../data/knowledgeCards')
const { listBeginnerTopics, searchKnowledge } = require('../../services/knowledgeSearch')

const CATEGORIES = [
  { label: '全部', value: 'all' },
  { label: '喂食', value: 'feeding' },
  { label: '环境', value: 'environment' },
  { label: '温湿度', value: 'humidityTemperature' },
  { label: '蜕皮', value: 'shedding' },
  { label: '排便', value: 'stool' },
  { label: '体重', value: 'weight' },
  { label: '观察', value: 'healthObservation' }
]

function filterTopics(activeCategory) {
  if (activeCategory === 'all') {
    return listBeginnerTopics(KNOWLEDGE_TOPICS)
  }
  return listBeginnerTopics(KNOWLEDGE_TOPICS).filter((topic) => topic.category === activeCategory)
}

Page({
  data: {
    beginnerTopics: listBeginnerTopics(KNOWLEDGE_TOPICS).slice(0, 4),
    categories: CATEGORIES,
    activeCategory: 'all',
    topics: filterTopics('all'),
    searchQuery: '',
    searchResults: [],
    hasSearchResults: false
  },
  chooseCategory(event) {
    const activeCategory = event.currentTarget.dataset.value
    this.setData({
      activeCategory,
      topics: filterTopics(activeCategory)
    })
  },
  onSearchInput(event) {
    const searchQuery = event.detail.value || ''
    const results = searchKnowledge(searchQuery)
    const searchResults = Array.isArray(results) && results[0] && results[0].snippet ? results : []
    this.setData({
      searchQuery,
      searchResults,
      hasSearchResults: searchResults.length > 0
    })
  },
  clearSearch() {
    this.setData({
      searchQuery: '',
      searchResults: [],
      hasSearchResults: false
    })
  },
  openTopic(event) {
    wx.navigateTo({ url: `/pages/knowledge/detail?topicId=${event.currentTarget.dataset.topicId}` })
  },
  openSnippet(event) {
    wx.navigateTo({ url: `/pages/knowledge/detail?snippetId=${event.currentTarget.dataset.snippetId}` })
  }
})
```

- [ ] **Step 4: Update knowledge index markup**

Replace `pages/knowledge/index.wxml` with:

```xml
<view class="page knowledge-page stack">
  <view class="section-title">新手知识地图</view>

  <view class="search-box">
    <input class="search-input" value="{{searchQuery}}" placeholder="搜索喂食、温湿度、蜕皮" bindinput="onSearchInput" />
    <button wx:if="{{searchQuery}}" class="secondary-button search-clear" bindtap="clearSearch">清除</button>
  </view>

  <view wx:if="{{hasSearchResults}}" class="panel stack">
    <view class="section-title small">搜索结果</view>
    <view wx:for="{{searchResults}}" wx:key="snippet.id" class="snippet-row" bindtap="openSnippet" data-snippet-id="{{item.snippet.id}}">
      <view class="card-title">{{item.snippet.title}}</view>
      <view class="card-summary">{{item.snippet.shortAnswer}}</view>
      <view class="muted">{{item.topic.title}}</view>
    </view>
  </view>

  <view wx:if="{{searchQuery && !hasSearchResults}}" class="panel stack">
    <view class="empty">暂时没找到，可以先看看新手优先主题。</view>
  </view>

  <view wx:if="{{!searchQuery}}" class="panel stack">
    <view class="section-title small">新手优先</view>
    <view wx:for="{{beginnerTopics}}" wx:key="id" class="topic-row" bindtap="openTopic" data-topic-id="{{item.id}}">
      <view class="card-title">{{item.title}}</view>
      <view class="card-summary">{{item.summary}}</view>
    </view>
  </view>

  <view wx:if="{{!searchQuery}}" class="chip-row">
    <view wx:for="{{categories}}" wx:key="value" class="chip {{activeCategory === item.value ? 'active' : ''}}" bindtap="chooseCategory" data-value="{{item.value}}">
      {{item.label}}
    </view>
  </view>

  <view wx:if="{{!searchQuery}}" class="panel stack">
    <view wx:for="{{topics}}" wx:key="id" class="topic-row" bindtap="openTopic" data-topic-id="{{item.id}}">
      <view class="row">
        <view class="card-title">{{item.title}}</view>
        <text class="badge">优先 {{item.beginnerPriority}}</text>
      </view>
      <view class="card-summary">{{item.summary}}</view>
    </view>
  </view>
</view>
```

- [ ] **Step 5: Update knowledge detail logic**

Replace `pages/knowledge/detail.js` with:

```js
const {
  KNOWLEDGE_CARD_TOPIC_MAP,
  KNOWLEDGE_SOURCES,
  getKnowledgeSnippetById,
  getKnowledgeTopicById
} = require('../../data/knowledgeCards')
const { listSnippetsByTopicId } = require('../../services/knowledgeSearch')

function uniqueSources(sourceIds) {
  return [...new Set(sourceIds)].map((id) => KNOWLEDGE_SOURCES[id]).filter(Boolean)
}

Page({
  data: {
    topic: null,
    snippets: [],
    selectedSnippetId: '',
    references: []
  },
  onLoad(query) {
    const snippet = query.snippetId ? getKnowledgeSnippetById(query.snippetId) : null
    const topicId = query.topicId || (snippet ? snippet.topicId : '') || KNOWLEDGE_CARD_TOPIC_MAP[query.id]
    const topic = getKnowledgeTopicById(topicId)
    if (!topic) {
      wx.showToast({ title: '知识内容不存在', icon: 'none' })
      wx.navigateBack()
      return
    }

    const snippets = listSnippetsByTopicId(topic.id)
    const sourceIds = [...topic.sourceIds, ...snippets.flatMap((item) => item.sourceIds)]
    this.setData({
      topic,
      snippets,
      selectedSnippetId: snippet ? snippet.id : '',
      references: uniqueSources(sourceIds)
    })
  }
})
```

- [ ] **Step 6: Update knowledge detail markup**

Replace `pages/knowledge/detail.wxml` with:

```xml
<view class="page knowledge-detail-page stack" wx:if="{{topic}}">
  <view class="panel stack">
    <view class="detail-title">{{topic.title}}</view>
    <view class="summary">{{topic.summary}}</view>
  </view>

  <view wx:for="{{snippets}}" wx:key="id" class="panel stack snippet-detail {{selectedSnippetId === item.id ? 'selected' : ''}}">
    <view class="section-title small">{{item.title}}</view>
    <view class="question">{{item.question}}</view>
    <view class="body strong">{{item.shortAnswer}}</view>

    <view class="section-title tiny">为什么</view>
    <view class="body">{{item.why}}</view>

    <view class="section-title tiny">怎么做</view>
    <view class="body">{{item.howTo}}</view>

    <view class="section-title tiny">需要留意</view>
    <view class="body">{{item.watchFor}}</view>

    <view wx:if="{{item.notMedicalAdvice}}" class="safety-note">{{item.seekHelpWhen}}</view>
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

- [ ] **Step 7: Add page styles**

Append to `pages/knowledge/index.wxss`:

```css
.search-box {
  display: flex;
  gap: 8px;
  align-items: center;
}

.search-input {
  flex: 1;
  min-height: 40px;
  padding: 0 12px;
  border: 1px solid #E4DED2;
  border-radius: 8px;
  background: #FFFDF8;
  color: #20342C;
}

.search-clear {
  width: 72px;
  min-height: 40px;
  padding: 0;
}

.topic-row,
.snippet-row {
  padding: 12px 0;
  border-bottom: 1px solid #EDE7DC;
}

.topic-row:last-child,
.snippet-row:last-child {
  border-bottom: 0;
}
```

Append to `pages/knowledge/detail.wxss`:

```css
.snippet-detail.selected {
  border-color: #1F7A5A;
}

.question {
  color: #6F776F;
  font-size: 14px;
}

.strong {
  font-weight: 700;
  color: #20342C;
}

.tiny {
  font-size: 13px;
  margin-top: 4px;
}

.safety-note {
  padding: 10px;
  border-radius: 8px;
  background: #F6F4EF;
  color: #6F776F;
  font-size: 13px;
  line-height: 1.5;
}
```

- [ ] **Step 8: Run page and service tests**

Run: `npm test -- tests/pages/knowledge-page.test.js tests/services/knowledgeSearch.test.js tests/services/knowledgeCards.test.js`

Expected: PASS with all selected tests passing.

- [ ] **Step 9: Run type checking**

Run: `npm run typecheck`

Expected: PASS with no TypeScript errors.

- [ ] **Step 10: Commit**

```bash
git add pages/knowledge/index.js pages/knowledge/index.wxml pages/knowledge/index.wxss pages/knowledge/detail.js pages/knowledge/detail.wxml pages/knowledge/detail.wxss tests/pages/knowledge-page.test.js
git commit -m "feat: upgrade knowledge pages"
```

---

### Task 5: Full Regression and Release Readiness

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: all tasks in this plan.
- Produces: updated README feature summary and final verification.

- [ ] **Step 1: Update README feature list**

Modify the `第一版功能` section in `README.md` by adding two bullets after “轻量知识卡和内容来源”:

```md
- 结构化知识主题和知识片段
- 首页推荐具体知识片段
```

- [ ] **Step 2: Run all tests**

Run: `npm test`

Expected: PASS with all tests passing.

- [ ] **Step 3: Run type checking**

Run: `npm run typecheck`

Expected: PASS with no TypeScript errors.

- [ ] **Step 4: Verify staged diff hygiene**

Run: `git diff --check`

Expected: no output and exit code 0.

- [ ] **Step 5: Commit README update**

```bash
git add README.md
git commit -m "docs: describe structured knowledge base"
```

- [ ] **Step 6: Final branch status check**

Run: `git status --short --branch`

Expected: only known unrelated local files remain, such as the existing DevTools `project.config.json` change and untracked `assets/` files. No source or test files from this plan should be unstaged.

---

## Self-Review Notes

- Spec coverage: Tasks cover structured topics and snippets, source metadata, local search, homepage snippet recommendations, topic detail pages, compatibility mapping, safety metadata, tests, and README update.
- Scope control: The plan does not implement a large language model, vector search, cloud storage, content management backend, user publishing, diagnosis, treatment, or medication advice.
- Type consistency: `KnowledgeTopic`, `KnowledgeSnippet`, `RecommendedKnowledgeSnippet`, and `KnowledgeSearchResult` are introduced before service and page tasks consume them.
