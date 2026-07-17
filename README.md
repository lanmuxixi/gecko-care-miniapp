# 守宫日记

微信小程序项目，用来记录豹纹守宫的日常饲养信息。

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

## 本地运行

1. 安装依赖：`npm install`
2. 安装微信开发者工具后，导入本目录。
3. 还没有 AppID 时可用游客模式打开；创建正式小程序后，再把 `project.config.json` 里的 `appid` 改成真实 AppID。

## 验证命令

- `npm test`：运行服务和测试 harness。
- `npm run typecheck`：检查 TypeScript 类型。
- `npm run devtools:open`：用微信开发者工具打开当前项目。

## 后续范围

后续版本可以评估 CloudBase、云函数、跨设备同步和消息能力；这些能力不属于第一版，第一版无需配置 CloudBase。
