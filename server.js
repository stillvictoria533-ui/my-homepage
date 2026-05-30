// 个人主页的本地小后端：
//  1) 托管静态页面（index.html 等）
//  2) 提供 /api/chat 接口，代替前端去请求 DeepSeek
//
// 关键安全点：API 密钥只从服务器端的 .env 读取，绝不出现在前端代码或仓库里。
// 详见 README.md「第一原则」。

const http = require('http');
const fs = require('fs');
const path = require('path');

// ---------- 读取 .env（不依赖任何第三方库）----------
(function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
})();

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.DEEPSEEK_API_KEY;
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash';
const API_URL = 'https://api.deepseek.com/chat/completions';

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

// ---------- 静态文件服务 ----------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.ico':  'image/x-icon'
};

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  // 防止路径穿越，限制在本目录内
  const filePath = path.join(__dirname, path.normalize(urlPath));
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(buf);
  });
}

// ---------- /api/chat：代理 DeepSeek ----------
function handleChat(req, res) {
  if (!API_KEY) {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ error: '服务器未配置 DEEPSEEK_API_KEY，请检查 .env 文件' }));
  }
  let body = '';
  req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
  req.on('end', async () => {
    try {
      const { message, history = [] } = JSON.parse(body || '{}');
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
        console.error('[DeepSeek 报错]', r.status, detail);
        res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: 'DeepSeek 接口报错', status: r.status, detail }));
      }
      const data = await r.json();
      const reply = (data.choices && data.choices[0] && data.choices[0].message
        && data.choices[0].message.content || '').trim();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ reply }));
    } catch (e) {
      console.error('[服务异常]', e);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: String(e && e.message || e) }));
    }
  });
}

// ---------- 启动 ----------
http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/chat') return handleChat(req, res);
  serveStatic(req, res);
}).listen(PORT, () => {
  console.log(`\n✅ 个人主页已启动： http://localhost:${PORT}`);
  console.log(`   使用模型：${MODEL}`);
  console.log(API_KEY ? '   密钥：已从 .env 读取 ✓' : '   ⚠️  未检测到密钥，请先配置 .env');
  console.log('   按 Ctrl + C 停止\n');
});
