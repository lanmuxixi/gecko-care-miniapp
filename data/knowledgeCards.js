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
    id: 'arrival-first-week-calm', topicId: 'arrival-adjustment', title: '刚到家前几天怎么减少打扰', question: '刚到家前几天应该怎么照顾？', shortAnswer: '刚到家先让环境稳定下来，减少上手和频繁打扰。', why: '环境变化会让守宫需要适应时间，稳定的温度、躲避和安静环境能帮助它慢慢进入节奏。', howTo: '确认温区、冷区、躲避和饮水后，前几天以观察为主，记录食欲、精神状态和排便，不急着频繁互动。', watchFor: '如果同时出现持续拒食、明显精神差、快速消瘦或其他异常，要比单纯躲藏更重视。', seekHelpWhen: '持续恶化、快速消瘦或出现明显异常时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['到家', '适应', '躲藏', '不吃', '新环境', '减少打扰'], relatedRecordTypes: ['feeding', 'healthObservation'], relatedTaskTypes: ['feeding', 'healthObservation'], relatedRiskHintTypes: ['feedingGap'], sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'food-refusal-observe-first', topicId: 'food-refusal-watch', title: '拒食时先观察什么', question: '守宫不吃东西时先看什么？', shortAnswer: '先结合到家时间、温度、精神状态和体重趋势观察，不要只凭一天食欲下结论。', why: '食欲会受适应期、温度、喂食节奏和个体状态影响，连续记录比单次判断更可靠。', howTo: '记录喂食日期、食物类型、是否吃完、精神状态和体重；同时确认温区、冷区和躲避是否稳定。', watchFor: '持续拒食并伴随精神差、体重下降或异常症状时，需要提高关注。', seekHelpWhen: '持续拒食且状态变差、体重明显下降或出现受伤肿胀等异常时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['拒食', '不吃', '食欲', '喂食', '体重下降', '精神差'], relatedRecordTypes: ['feeding', 'weight', 'healthObservation'], relatedTaskTypes: ['feeding', 'weight', 'healthObservation'], relatedRiskHintTypes: ['feedingGap', 'weightDropWatch'], sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'feeding-age-rhythm', topicId: 'feeding-rhythm', title: '按年龄阶段安排喂食', question: '豹纹守宫多久喂一次？', shortAnswer: '喂食节奏要结合年龄阶段和个体状态，幼体通常更频繁，成体可以拉开间隔。', why: '不同阶段的生长和代谢节奏不同，固定记录能帮助你判断自己的守宫是否适应当前节奏。', howTo: '每次记录食物类型、数量、食欲和是否吃完；不要只记“喂了”，也要看后续精神、排便和体重。', watchFor: '连续多次明显不吃、精神状态变差或体重持续下降时，需要继续观察趋势。', seekHelpWhen: '拒食持续并伴随精神差、体重下降或异常症状时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['喂食', '年龄', '幼体', '成体', '食欲', '频率'], relatedRecordTypes: ['feeding'], relatedTaskTypes: ['feeding'], relatedRiskHintTypes: ['feedingGap'], sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'temperature-gradient-recording', topicId: 'humidity-temperature', title: '分别记录温区和冷区', question: '为什么要分别记录温区和冷区？', shortAnswer: '分别记录温区和冷区能帮助判断环境是否形成温度梯度。', why: '豹纹守宫需要在不同温度区域之间移动，只有一个温度数字很难说明整体环境是否合适。', howTo: '记录温区、冷区和环境湿度；如果连续偏离建议范围，先检查温湿度计位置、加热设备和垫材。', watchFor: '连续偏离时不要只看单次数字，应结合设备位置和后续记录判断趋势。', seekHelpWhen: '温湿度持续异常且同时出现拒食、精神差、蜕皮异常等情况时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['温区', '冷区', '温度梯度', '湿度', '温湿度计', '环境'], relatedRecordTypes: ['temperatureHumidity'], relatedTaskTypes: ['temperatureHumidity'], relatedRiskHintTypes: ['temperatureHumidityWatch'], sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'temperature-humidity-continuous-deviation', topicId: 'humidity-temperature', title: '连续偏离时先排查记录和设备', question: '温湿度连续偏离建议范围时先做什么？', shortAnswer: '先连续记录并检查测量位置、设备和环境变化，不要只根据一次读数频繁调整。', why: '连续偏离比单次波动更值得关注；保留记录能帮助区分测量误差、设备问题和环境变化。', howTo: '在相同位置记录温区、冷区和湿度，检查温湿度计、电源、加热设备和垫材是否变化；每次只调整一个因素并继续记录。', watchFor: '连续多次偏离，或偏离同时伴随拒食、精神差、蜕皮异常等情况时，需要提高关注。', seekHelpWhen: '排查并调整后温湿度仍持续异常，且守宫同时出现拒食、精神差、蜕皮异常或其他明显异常时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['连续偏离', '温湿度', '温度', '湿度', '设备', '记录'], relatedRecordTypes: ['temperatureHumidity'], relatedTaskTypes: ['temperatureHumidity'], relatedRiskHintTypes: ['temperatureHumidityWatch'], sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'humid-hide-shedding-watch', topicId: 'shedding-humid-hide', title: '湿躲避和蜕皮观察', question: '湿躲避为什么重要？', shortAnswer: '湿躲避能帮助守宫在需要时获得更高湿度，尤其和蜕皮观察有关。', why: '蜕皮状态会受环境布置、湿度和个体状态影响，脚趾、尾尖和眼周需要特别观察。', howTo: '准备湿躲避并保持清洁；发现蜕皮后记录是否完整，重点看脚趾、尾尖和眼周。', watchFor: '反复蜕皮不完整、局部残留明显或状态变差时，需要继续观察。', seekHelpWhen: '残留明显、局部异常或精神状态变差时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['湿躲避', '蜕皮', '脚趾', '尾尖', '眼周', '湿度'], relatedRecordTypes: ['shedding', 'temperatureHumidity'], relatedTaskTypes: ['shedding', 'temperatureHumidity'], relatedRiskHintTypes: ['temperatureHumidityWatch'], sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'stool-and-feeding-context', topicId: 'stool-observation', title: '排便要和喂食一起看', question: '排便记录怎么看？', shortAnswer: '排便节奏要和喂食、温度、适应期一起看，不用过度解读单次变化。', why: '排便会受喂食量、温度、适应期和个体差异影响，连续记录更有参考价值。', howTo: '看到排便就记录日期和大致状态，必要时补充备注；和喂食记录放在一起看。', watchFor: '长时间没有排便且同时拒食、精神差或腹部异常时，需要更谨慎观察。', seekHelpWhen: '长时间无排便并伴随精神差、拒食或腹部异常时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['排便', '便便', '喂食', '温度', '适应期', '腹部'], relatedRecordTypes: ['stool', 'feeding'], relatedTaskTypes: ['stool', 'feeding'], relatedRiskHintTypes: [], sourceIds: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'weight-trend-not-single-number', topicId: 'weight-trend', title: '看体重趋势，不看单次数字', question: '多久称一次体重比较合适？', shortAnswer: '固定频率称重，看趋势比看单次数字更有用。', why: '单次读数会受称重时间、状态和误差影响，连续趋势更能帮助发现长期变化。', howTo: '尽量在相似时间、相似状态下称重并记录克数；不要为了追数字每天频繁打扰。', watchFor: '和上次记录相比下降明显，或连续下降时，需要结合食欲和精神状态继续观察。', seekHelpWhen: '体重明显下降且伴随拒食、精神差或其他异常时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['体重', '称重', '趋势', '下降', '克数', '食欲'], relatedRecordTypes: ['weight'], relatedTaskTypes: ['weight'], relatedRiskHintTypes: ['weightDropWatch'], sourceIds: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'environment-basic-layout', topicId: 'environment-setup', title: '新手先确认基础环境', question: '环境布置先看哪几项？', shortAnswer: '新手先确认温度梯度、躲避、饮水和湿躲避这些基础项。', why: '稳定环境是喂食、蜕皮和日常状态观察的基础，复杂装饰不如基础条件可靠。', howTo: '确认温区、冷区、至少一个躲避、清洁饮水和湿躲避；记录温湿度帮助复盘。', watchFor: '环境频繁变化、温湿度连续偏离或守宫长期无法安心躲藏时，需要调整观察。', seekHelpWhen: '环境调整后仍持续拒食、精神差或出现明显异常时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['环境', '布置', '温度梯度', '躲避', '饮水', '湿躲避'], relatedRecordTypes: ['temperatureHumidity', 'healthObservation'], relatedTaskTypes: ['temperatureHumidity', 'healthObservation'], relatedRiskHintTypes: ['temperatureHumidityWatch'], sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'beginner-mistakes-overhandling', topicId: 'new-keeper-mistakes', title: '新手常见误区：频繁打扰', question: '新手最容易忽略什么？', shortAnswer: '刚开始最容易频繁打扰或频繁调整环境，反而不利于稳定观察。', why: '新手很想确认状态，但守宫需要稳定环境和固定节奏，频繁变化会让记录更难判断。', howTo: '先建立固定记录节奏：喂食、温湿度、体重和观察；每次只调整一个变量，方便复盘。', watchFor: '如果调整很多东西后状态仍不稳定，要回到记录里看变化，而不是继续频繁改动。', seekHelpWhen: '出现明显异常、持续恶化或你无法判断严重程度时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['新手', '误区', '打扰', '上手', '调整环境', '观察'], relatedRecordTypes: ['healthObservation'], relatedTaskTypes: ['healthObservation'], relatedRiskHintTypes: [], sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  },
  {
    id: 'seek-help-boundary', topicId: 'help-boundary', title: '什么时候需要咨询专业人士', question: '什么时候不能只靠自己观察？', shortAnswer: '持续恶化、明显受伤、快速消瘦或多个异常同时出现时，不要只依赖小程序。', why: '小程序只能帮助记录和整理观察，不能替代面对面的专业判断。', howTo: '准备最近的喂食、温湿度、体重、排便、蜕皮和异常观察记录，咨询有爬宠经验的专业人士。', watchFor: '持续拒食、精神明显变差、快速体重下降、受伤、异常肿胀或行动明显异常都需要更谨慎。', seekHelpWhen: '出现持续恶化、受伤、明显消瘦、精神很差或你无法判断严重程度时，建议咨询有爬宠经验的专业人士。', notMedicalAdvice: true, keywords: ['咨询', '专业人士', '异常', '受伤', '消瘦', '精神差'], relatedRecordTypes: ['feeding', 'temperatureHumidity', 'weight', 'stool', 'shedding', 'healthObservation'], relatedTaskTypes: ['healthObservation'], relatedRiskHintTypes: ['feedingGap', 'temperatureHumidityWatch', 'weightDropWatch'], sourceIds: ['vca-leopard-gecko-care', 'rspca-leopard-gecko-care'], prohibitedClaims: SAFETY_PROHIBITED_CLAIMS
  }
]

/** @type {KnowledgeTopic[]} */
const KNOWLEDGE_TOPICS = [
  { id: 'arrival-adjustment', title: '到家适应', category: 'healthObservation', summary: '刚到家先稳定环境、减少打扰，记录食欲和精神状态。', beginnerPriority: 1, relatedRecordTypes: ['feeding', 'healthObservation'], relatedRuleTypes: ['arrivalWatch'], snippetIds: ['arrival-first-week-calm'], sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'] },
  { id: 'food-refusal-watch', title: '拒食观察', category: 'feeding', summary: '拒食先结合适应期、温度、精神状态和体重趋势看。', beginnerPriority: 2, relatedRecordTypes: ['feeding', 'weight', 'healthObservation'], relatedRuleTypes: ['feedingGap', 'weightDropWatch'], snippetIds: ['food-refusal-observe-first'], sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'] },
  { id: 'feeding-rhythm', title: '喂食节奏', category: 'feeding', summary: '按年龄阶段安排喂食，记录食物、数量和食欲。', beginnerPriority: 3, relatedRecordTypes: ['feeding'], relatedRuleTypes: ['feedingIntervalDays'], snippetIds: ['feeding-age-rhythm'], sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'] },
  { id: 'humidity-temperature', title: '温湿度', category: 'humidityTemperature', summary: '分别记录温区、冷区和环境湿度，优先看连续趋势。', beginnerPriority: 4, relatedRecordTypes: ['temperatureHumidity'], relatedRuleTypes: ['temperatureRange', 'humidityRange'], snippetIds: ['temperature-gradient-recording', 'temperature-humidity-continuous-deviation'], sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'] },
  { id: 'shedding-humid-hide', title: '湿躲避和蜕皮', category: 'shedding', summary: '准备湿躲避，蜕皮时重点观察脚趾、尾尖和眼周。', beginnerPriority: 5, relatedRecordTypes: ['shedding', 'temperatureHumidity'], relatedRuleTypes: ['sheddingObservationEnabled', 'humidityRange'], snippetIds: ['humid-hide-shedding-watch'], sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'] },
  { id: 'stool-observation', title: '排便观察', category: 'stool', summary: '排便要和喂食、温度、适应期一起看。', beginnerPriority: 6, relatedRecordTypes: ['stool', 'feeding'], relatedRuleTypes: ['stoolObservationEnabled'], snippetIds: ['stool-and-feeding-context'], sourceIds: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'] },
  { id: 'weight-trend', title: '体重趋势', category: 'weight', summary: '固定频率称重，看趋势，不用每天称。', beginnerPriority: 7, relatedRecordTypes: ['weight'], relatedRuleTypes: ['weightCheckIntervalDays', 'weightDropWatchPercent'], snippetIds: ['weight-trend-not-single-number'], sourceIds: ['vca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'] },
  { id: 'environment-setup', title: '环境布置', category: 'environment', summary: '先确认温度梯度、躲避、饮水和湿躲避。', beginnerPriority: 8, relatedRecordTypes: ['temperatureHumidity', 'healthObservation'], relatedRuleTypes: ['temperatureRange', 'humidityRange'], snippetIds: ['environment-basic-layout'], sourceIds: ['rspca-leopard-gecko-care', 'reptifiles-leopard-gecko-care'] },
  { id: 'new-keeper-mistakes', title: '新手常见误区', category: 'healthObservation', summary: '先建立稳定记录节奏，避免频繁打扰和频繁调整。', beginnerPriority: 9, relatedRecordTypes: ['healthObservation'], relatedRuleTypes: [], snippetIds: ['beginner-mistakes-overhandling'], sourceIds: ['reptifiles-leopard-gecko-care', 'vca-leopard-gecko-care'] },
  { id: 'help-boundary', title: '什么时候需要咨询专业人士', category: 'healthObservation', summary: '小程序帮助记录和观察，但不能替代专业判断。', beginnerPriority: 10, relatedRecordTypes: ['feeding', 'temperatureHumidity', 'weight', 'stool', 'shedding', 'healthObservation'], relatedRuleTypes: ['feedingGap', 'temperatureHumidityWatch', 'weightDropWatch'], snippetIds: ['seek-help-boundary'], sourceIds: ['vca-leopard-gecko-care', 'rspca-leopard-gecko-care'] }
]

const KNOWLEDGE_CARD_TOPIC_MAP = {
  'feeding-basics': 'feeding-rhythm',
  'humidity-temperature-basics': 'humidity-temperature',
  'shedding-basics': 'shedding-humid-hide',
  'stool-basics': 'stool-observation',
  'weight-watch': 'weight-trend',
  'health-observation-basics': 'help-boundary'
}

/** @type {KnowledgeCard[]} */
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
