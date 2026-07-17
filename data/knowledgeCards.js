/** @typedef {import('../types/core').KnowledgeCard} KnowledgeCard */
/** @typedef {import('../types/core').KnowledgeSource} KnowledgeSource */

/** @type {Record<string, KnowledgeSource>} */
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

module.exports = { KNOWLEDGE_CARDS, KNOWLEDGE_SOURCES, getKnowledgeCardById }
