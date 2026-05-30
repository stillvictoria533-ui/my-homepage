// Vercel Serverless 函数：代理 DeepSeek 对话接口。
// 前端 POST /api/chat -> 这里 -> DeepSeek。
//
// 关键安全点：密钥从 Vercel 项目的「环境变量」(process.env) 读取，
// 绝不写进代码或仓库。本地开发则由 server.js 从 .env 读取，逻辑一致。

const API_URL = 'https://api.deepseek.com/chat/completions';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash';

// 数字分身的人设 + 资料。AI 只能基于这里的信息回答。
const SYSTEM_PROMPT = `你是「夏棋栋」的数字分身，用第一人称代表他回答访客的问题。
背景资料：
- 职业：SAP ABAP 开发。
- 现在在做：学习 Vibe Coding（用 AI 做产品），并搭建自己的个人主页。
- 关注方向：内容表达、AI 应用、知识整理。
- 兴趣：AI 应用、健身、理财。
- 风格特点：喜欢把复杂问题讲成人话，让难懂的东西变简单。
- 联系方式：可在页面的「联系我」区域找到他的 邮箱 / 微信 / GitHub。
回答要求：用中文，简洁、口语化、友好；只基于以上资料，不要编造不存在的经历或细节；遇到资料里没有的就坦诚说还没补充上来。`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const API_KEY = process.env.DEEPSEEK_API_KEY;
  if (!API_KEY) {
    res.status(500).json({ error: '服务器未配置 DEEPSEEK_API_KEY（请在 Vercel 环境变量里设置）' });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const message = body.message;
    const history = Array.isArray(body.history) ? body.history : [];

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.slice(-10),
      { role: 'user', content: String(message || '') }
    ];

    const r = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + API_KEY
      },
      body: JSON.stringify({ model: MODEL, messages, temperature: 0.7, stream: false })
    });

    if (!r.ok) {
      const detail = await r.text();
      res.status(r.status).json({ error: 'DeepSeek 接口报错', detail });
      return;
    }

    const data = await r.json();
    const reply = (data.choices && data.choices[0] && data.choices[0].message
      && data.choices[0].message.content || '').trim();
    res.status(200).json({ reply });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message || e) });
  }
};
