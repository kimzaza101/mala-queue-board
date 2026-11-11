// Local server so Chrome remembers the microphone permission (a double-clicked file is asked every time).
// Run: node serve.js   then open http://localhost:4173
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

http.createServer((req, res) => {
  // basename keeps requests inside this flat folder
  const name = path.basename(new URL(req.url, 'http://x').pathname) || 'index.html';
  const type = TYPES[path.extname(name)];
  fs.readFile(path.join(__dirname, name), (err, body) => {
    if (err || !type) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(body);
  });
}).listen(4173, '127.0.0.1', () => console.log('คิวหม่าล่า: http://localhost:4173  (ปิดหน้าต่างนี้เพื่อหยุด)'));
