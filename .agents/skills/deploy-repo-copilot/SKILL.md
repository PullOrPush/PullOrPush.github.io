---
name: deploy-repo-copilot
description: 为公开 GitHub 仓库部署或维护使用访客自身 GitHub Copilot 订阅的问答助手。适用于 GitHub Pages 主页接入、Render Blueprint 部署、OAuth 回调配置与上线验收。
---

# 部署仓库 Copilot 问答助手

从用户指定的仓库、公开资料范围和发布目标开始。先读取当前分支的实现和托管配置，找出现有服务并复用。若用户只要求规划或排错，按相应范围执行；发布请求才涉及线上变更。

## 复用实现

[参考仓库](https://github.com/PullOrPush/PullOrPush.github.io) 中，`copilot-site/` 是可独立部署的问答站，根目录 `index.html` 是已有 Pages 主页，`render.yaml` 声明后端服务。移植到其他仓库时，先确认实际路径、默认分支和所有者；保留目标主页设计，在原页面增加问答入口。

- 知识来源：读取约定范围内的公开 README 或文档。在参考实现中同步 `backend/sources.json`，并修改 `backend/retrieval.mjs` 中的仓库所有者、分支、路径和引用链接。按段落检索，把命中原文和出处随问题送入模型。需要引用长期稳定时，将链接固定到抓取资料时的提交。
- 用量归属：用访客 OAuth 用户令牌创建 Copilot SDK 客户端和会话，关闭本机登录回退。访客令牌留在后端，浏览器只持有短期站内会话。各访客分别保存历史。纯问答关闭工具调用。升级 SDK 时核对发布版本的令牌、权限及运行时接口。[官方 OAuth 指南](https://docs.github.com/en/copilot/how-tos/copilot-sdk/setup/github-oauth)
- 部署拓扑：优先沿用现有配置。参考实现由 Render 同源提供问答页面与 API，主页链接至服务的 `/#ask`。如果用户要求在 Pages 页面内直接对话，需要同时把前端 `apiOrigin` 指向后端，把后端 `FRONTEND_ORIGIN` 设为 Pages 的精确来源，并检查跨域请求和弹窗消息的来源校验。

## 发布到 Render

1. 对照代码检查 Blueprint 的服务根目录、Node 版本、构建和启动命令、健康检查。保留 SDK 的平台依赖。用户选择免费部署时，确认 Web Service 为 `plan: free`，在 Render 核对费用和当前额度；免费实例休眠后首次请求可能较慢。[免费档说明](https://render.com/docs/free)
2. 在 GitHub Developer settings 注册或复用 OAuth App。回调地址为后端 HTTPS 来源加 `/auth/callback`。将 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET` 通过托管平台的环境变量注入。需要用户操作时给出具体设置位置，密钥由用户在平台填写。
3. 将应用和 Blueprint 提交至选定分支。Render 中新建 Blueprint 或同步已有 Blueprint，确认关联仓库和分支。服务创建成功后打开 **Resources → Web Service → Events**，查看部署是否达到 **Live**。若失败，先查看该次构建或启动日志，定位原因后再部署。
4. 取得 Render 实际分配的公开网址。核对 GitHub OAuth App 回调地址与服务生成的 `redirect_uri` 完全一致，包括可能的域名后缀。参考后端使用 `PUBLIC_ORIGIN` 或 Render 的 `RENDER_EXTERNAL_URL` 推导地址。

## 验收与维护

- 请求公开服务根路径，确认返回问答页。检查 `/auth/start` 的首个响应为跳向 GitHub 授权页的 302，且包含预期 client ID、回调地址、state 和 PKCE challenge。检查时避免输出完整会话或令牌。
- 将入口接到主页后，从实际 Pages 网址确认新入口已发布并可访问。提交成功、Blueprint 同步成功、Web Service 在线和模型成功回答是四个独立状态，分别记录观察结果。
- 用有 Copilot 权限的访客账户完成一次授权，询问能在仓库中核对的问题，打开引用检查答案，再尝试追问和退出。若需由用户完成授权，报告已验证的环节和剩下的操作；仅凭 302 无法确认模型用量或回答成功。
- 资料更新时同步快照和引用，SDK 或运行时更新时复核授权与问答。服务重启或休眠后，参考实现的内存会话可能需要重新授权。重复部署前先确认是否已有进行中的部署；涉及付费升级、额外权限或私有资料时重新确认范围。
