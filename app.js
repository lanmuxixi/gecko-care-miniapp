const { CLOUD_ENV } = require('./utils/config')

App({
  onLaunch() {
    if (wx.cloud && CLOUD_ENV && CLOUD_ENV !== 'replace-with-your-env-id') {
      wx.cloud.init({
        env: CLOUD_ENV,
        traceUser: true
      })
    }
  },
  globalData: {
    petName: ''
  }
})
