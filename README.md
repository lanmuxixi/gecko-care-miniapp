# 守宫日记

微信小程序项目，用来记录豹纹守宫的日常饲养信息。

## 本地开发

1. 安装依赖：`npm install`
2. 安装微信开发者工具后，导入本目录。
3. 还没有 AppID 时可用游客模式打开；创建正式小程序后，把 `project.config.json` 里的 `appid` 改成真实 AppID。
4. 创建 CloudBase 环境后，把 `utils/config.js` 里的 `CLOUD_ENV` 改成真实环境 ID。

## 常用命令

- `npm run typecheck`：检查小程序 API 类型配置。
- `npm run devtools:open`：用微信开发者工具打开当前项目。
- `npm run devtools:login`：触发微信开发者工具登录。
- `npm run devtools:build-npm`：让微信开发者工具构建小程序 npm。
- `WECHAT_APPID=你的AppID npm run ci:preview`：生成预览二维码，需要小程序后台下载的上传密钥 `private.key`。

## 已配置

- 原生微信小程序结构
- CloudBase 初始化占位
- 获取用户 OpenID 的云函数占位
- `miniprogram-ci` 预览/上传依赖
- 小程序 API 类型提示
