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
