# 夏棋栋 · 个人主页

一个个人主页，带一个由 **DeepSeek 大模型**驱动的「数字分身」聊天区。

---

## 🔒 第一原则：密钥永远不进代码仓库

这是本项目最重要的一条，优先级高于一切功能：

- **API 密钥只存放在 `.env` 文件里**，而 `.env` 已被 `.gitignore` 排除，不会被提交到仓库。
- **前端代码（`index.html`）里不出现任何密钥**。网页只跟本地后端 `/api/chat` 对话，由后端拿着密钥去请求 DeepSeek。
- 想分享配置项时，用不含真实密钥的 **`.env.example`** 作模板。
- 如果密钥不慎泄露（贴到聊天、截图、推到公开仓库等），请立刻到 DeepSeek 控制台**重新生成一个**，旧的作废。

> 为什么不能直接写在网页里？因为纯前端的网页，任何访客打开「查看源代码」就能看到密钥。所以必须有一个后端来保管它。

---

## 📁 项目结构

| 文件 | 作用 |
|------|------|
| `index.html` | 整个网页（结构 + 样式 + 前端逻辑，单文件） |
| `server.js` | 本地后端：托管网页 + 代理 DeepSeek 接口 |
| `.env` | **存放密钥**（不进仓库，需自己创建） |
| `.env.example` | 配置模板（可进仓库，不含真实密钥） |
| `.gitignore` | 指定 `.env` 等不进仓库 |
| `package.json` | 项目信息与启动脚本 |

---

## 🚀 如何运行

需要 Node.js 18 或更高版本（用到内置 `fetch`，无需安装任何依赖）。

1. 确保 `.env` 已存在并填好密钥（参考 `.env.example`）。
2. 在项目目录下启动后端：

   ```bash
   node server.js
   ```
   或者：`npm start`

3. 浏览器打开 **http://localhost:3000** —— 数字分身就会由真实 AI 回答了。

> 直接双击 `index.html`（不启动后端）也能打开页面，但聊天会自动**回退到内置的预设答案**，不调用 AI。

---

## 🤖 关于模型

- 当前使用的模型在 `.env` 的 `DEEPSEEK_MODEL` 指定，默认 `deepseek-v4-flash`。
- 该账户实际可用的模型有两个：`deepseek-v4-flash`（更快，推荐）和 `deepseek-v4-pro`（更强）。
- 想换模型时，只改 `.env` 里的 `DEEPSEEK_MODEL`，无需动代码。
- 数字分身的人设和资料写在 `server.js` 的 `SYSTEM_PROMPT` 里，想调整它的口吻或补充信息，改那一段即可。
- 线上（Vercel）用的是同一份逻辑，位于 `api/chat.js`，里面也有一份 `SYSTEM_PROMPT`，改口吻时记得两处一起改。

---

## ☁️ 部署到公网（Vercel）

整条路线：**本地 → GitHub 仓库 → Vercel → 公网链接**。

- `index.html`：作为静态文件直接托管。
- `api/chat.js`：作为 Vercel 的 Serverless 函数，承担 `/api/chat`（线上版的后端）。
- `server.js`：仅本地开发用，Vercel 不使用它。

部署步骤：

1. 把代码推到 GitHub 仓库（**确认 `.env` 没有被提交**，它已被 `.gitignore` 排除）。
2. 登录 [vercel.com](https://vercel.com) → 用 GitHub 登录 → **Import** 这个仓库 → 直接 Deploy。
3. 进入 Vercel 项目的 **Settings → Environment Variables**，添加：
   - `DEEPSEEK_API_KEY` = 你的密钥
   - `DEEPSEEK_MODEL` = `deepseek-v4-flash`
4. 在 **Deployments** 里点 **Redeploy**，让环境变量生效。
5. 打开 Vercel 给的公网链接（形如 `https://你的项目.vercel.app`），数字分身即可在线对话。

> 密钥只存在 Vercel 后台，永远不进仓库 —— 与本项目「第一原则」一致。
