/**
 * 本地测试用静态服务器（零依赖）
 * 用法: node server.js [端口]   默认 8080
 * 访问: http://localhost:8080/
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const os = require('os');
const { exec } = require('child_process');

const ROOT = __dirname;
const PORT = Number(process.argv[2] || process.env.PORT || 8080);

/* AI 工具可写的沙箱目录：只在这里面读写，越界一律拒绝 */
const WS_ROOT = path.join(ROOT, 'workspace');
try { fs.mkdirSync(WS_ROOT, { recursive: true }); } catch (e) {}

function resolveIn(rel) {
  const p = path.resolve(WS_ROOT, String(rel || '').replace(/^[\\/]+/, ''));
  if (p !== WS_ROOT && !p.startsWith(WS_ROOT + path.sep)) return null;
  return p;
}

function readBody(req) {
  return new Promise((resolve) => {
    let buf = '';
    req.on('data', (c) => { buf += c; if (buf.length > 4e6) req.destroy(); });
    req.on('end', () => {
      try { resolve(JSON.parse(buf || '{}')); } catch (e) { resolve(null); }
    });
    req.on('error', () => resolve(null));
  });
}

/* 危险命令静态识别：命中即拦截，只有前端在用户再次确认后带 force 才放行 */
const RISKY = [
  { re: /\b(format|diskpart|fdisk|mkfs)\b/i, label: '格式化 / 分区' },
  { re: /\b(del|erase)\b/i, label: '删除文件' },
  { re: /\b(rd|rmdir)\b/i, label: '删除目录' },
  { re: /(^|\s)rm\s+(-[a-z]*[rf][a-z]*\s+)+/i, label: '递归删除' },
  { re: /\bremove-item\b/i, label: 'PowerShell 删除' },
  { re: /\b(reg\s+delete|regedit|bcdedit)\b/i, label: '改注册表 / 引导' },
  { re: /\b(shutdown|restart-computer|stop-computer)\b/i, label: '关机 / 重启' },
  { re: /\b(taskkill|sc\s+delete|net\s+user)\b/i, label: '结束进程 / 改账号' },
  { re: /\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f|push\b[^\n]*--force)/i, label: 'Git 强改 / 强推' },
  { re: /\b(invoke-expression|iex)\b/i, label: '执行动态代码' },
  { re: /(curl|wget)[^|\n]*\|\s*(ba)?sh/i, label: '远程脚本直接执行' },
  { re: /\b(dd\s+if=|takeown|icacls|chmod\s+777)\b/i, label: '权限 / 磁盘写入' },
  { re: />\s*[A-Za-z]:\\/i, label: '写入盘符根路径' },
  { re: /\bset-executionpolicy\b/i, label: '改执行策略' },
  { re: /\b(npm\s+publish|cargo\s+publish|yarn\s+publish)\b/i, label: '发布包' }
];

function scanRisk(cmd) {
  const hits = [];
  RISKY.forEach((r) => { if (r.re.test(cmd) && hits.indexOf(r.label) < 0) hits.push(r.label); });
  return hits;
}

/* 受控工具执行：fs_list / fs_read / fs_write / fs_mkdir / run_cmd */
function runTool(name, args) {
  const a = args || {};
  const target = resolveIn(a.path);
  if (!target) return { ok: false, error: '路径越界：只能访问 workspace 目录' };

  if (name === 'fs_list') {
    const items = fs.readdirSync(target, { withFileTypes: true }).slice(0, 200).map((d) => ({
      name: d.name,
      dir: d.isDirectory(),
      size: d.isFile() ? (() => { try { return fs.statSync(path.join(target, d.name)).size; } catch (e) { return 0; } })() : 0,
    }));
    return { ok: true, path: path.relative(WS_ROOT, target) || '.', items };
  }
  if (name === 'fs_read') {
    const st = fs.statSync(target);
    if (st.isDirectory()) return { ok: false, error: '目标是目录，请用 fs_list' };
    if (st.size > 400 * 1024) return { ok: false, error: '文件超过 400KB，拒绝读取' };
    return { ok: true, path: path.relative(WS_ROOT, target), content: fs.readFileSync(target, 'utf8') };
  }
  if (name === 'fs_write') {
    const content = String(a.content == null ? '' : a.content);
    if (content.length > 400 * 1024) return { ok: false, error: '内容超过 400KB，拒绝写入' };
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
    return { ok: true, path: path.relative(WS_ROOT, target), bytes: Buffer.byteLength(content) };
  }
  if (name === 'fs_mkdir') {
    fs.mkdirSync(target, { recursive: true });
    return { ok: true, path: path.relative(WS_ROOT, target) };
  }
  if (name === 'run_cmd') {
    /* 命令执行：必须由前端在用户点「允许」后调用；cwd 锁在 workspace 内 */
    const cmd = String(a.cmd || '').trim();
    if (!cmd) return Promise.resolve({ ok: false, error: '缺少 cmd' });
    if (cmd.length > 2000) return Promise.resolve({ ok: false, error: '命令过长' });
    const cwd = resolveIn(a.cwd || '');
    if (!cwd) return Promise.resolve({ ok: false, error: '工作目录越界' });
    const risks = scanRisk(cmd);
    if (a.dry === true) {
      return Promise.resolve({ ok: true, dry: true, risks: risks });
    }
    if (risks.length && a.force !== true) {
      console.log('[block] ' + cmd + '  (' + risks.join('、') + ')');
      return Promise.resolve({ ok: false, blocked: true, risks: risks, error: '命中危险指令，已拦截' });
    }
    const started = Date.now();
    console.log('[run] ' + (risks.length ? '[FORCED] ' : '') + cmd + '  (cwd: ' + path.relative(WS_ROOT, cwd) + ')');
    return new Promise((resolve) => {
      exec(cmd, {
        cwd,
        timeout: 120000,
        maxBuffer: 2 * 1024 * 1024,
        windowsHide: true,
        encoding: 'utf8',
        shell: process.platform === 'win32' ? 'cmd.exe' : '/bin/sh',
      }, (err, stdout, stderr) => {
        resolve({
          ok: !err,
          code: err ? (typeof err.code === 'number' ? err.code : -1) : 0,
          ms: Date.now() - started,
          stdout: String(stdout || '').slice(-20000),
          stderr: String(stderr || '').slice(-8000),
        });
      });
    });
  }
  return { ok: false, error: '未知工具: ' + name };
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
};

function send(res, code, body, type) {
  res.writeHead(code, {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(url.parse(req.url).pathname);
  } catch (e) {
    return send(res, 400, 'Bad Request');
  }
  if (pathname === '/') pathname = '/index.html';

  // 端口/主机信息（账户页「登录的设备」用），仅本地服务提供
  if (pathname === '/__host') {
    return send(res, 200, JSON.stringify({
      host: os.hostname(),
      platform: os.platform(),
      release: os.release(),
    }), 'application/json; charset=utf-8');
  }

  // AI 工具通道：只读/写 workspace，路径越界直接拒绝
  if (pathname === '/__tool') {
    if (req.method !== 'POST') return send(res, 405, 'Method Not Allowed');
    return readBody(req).then(async (body) => {
      if (!body || !body.name) return send(res, 400, JSON.stringify({ ok: false, error: '缺少 name' }), 'application/json; charset=utf-8');
      let out;
      try {
        out = await runTool(body.name, body.args);
      } catch (e) {
        out = { ok: false, error: String((e && e.message) || e) };
      }
      send(res, 200, JSON.stringify(out), 'application/json; charset=utf-8');
    });
  }

  const filePath = path.join(ROOT, pathname);
  if (!filePath.startsWith(ROOT)) return send(res, 403, 'Forbidden');

  fs.stat(filePath, (err, stat) => {
    if (err) return send(res, 404, 'Not Found: ' + pathname);
    if (stat.isDirectory()) {
      const idx = path.join(filePath, 'index.html');
      return fs.stat(idx, (e2) => {
        if (e2) return send(res, 403, 'Directory listing disabled');
        streamFile(idx, res);
      });
    }
    streamFile(filePath, res);
  });

  function streamFile(p, res2) {
    const type = MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';
    res2.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    fs.createReadStream(p).pipe(res2);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('服务已启动: http://localhost:' + PORT + '/');
  console.log('根目录: ' + ROOT);
  console.log('按 Ctrl+C 停止');
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error('端口 ' + PORT + ' 已被占用，换一个: node server.js 8081');
  else console.error(e);
  process.exit(1);
});
