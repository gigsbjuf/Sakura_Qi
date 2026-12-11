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

const ROOT = __dirname;
const PORT = Number(process.argv[2] || process.env.PORT || 8080);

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

  // 本机信息（账户页「登录的设备」用），仅本地服务提供
  if (pathname === '/__host') {
    return send(res, 200, JSON.stringify({
      host: os.hostname(),
      platform: os.platform(),
      release: os.release(),
    }), 'application/json; charset=utf-8');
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
