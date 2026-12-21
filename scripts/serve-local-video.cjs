const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const host = process.argv[2];
const port = Number(process.argv[3] || 8765);
if (!host || !/^\d+\.\d+\.\d+\.\d+$/.test(host)) throw Error('Pass the local Wi-Fi IPv4 address.');
const video = path.join(__dirname, '..', 'Progress pictures', 'Wildbound - Flame Skull and Lich Treasure.mp4');
const size = fs.statSync(video).size;
const token = crypto.randomBytes(16).toString('hex');
const pagePath = '/' + token + '/';
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Wildbound • Gameplay video</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101a19;color:#eee8d4;font:16px system-ui,sans-serif;min-height:100vh;display:grid;place-items:center;padding:20px}
main{width:min(960px,100%)}small{color:#a5df87;letter-spacing:.16em;text-transform:uppercase}
h1{font-size:clamp(26px,6vw,48px);line-height:1.08;margin:10px 0 18px}
video{display:block;width:100%;height:auto;background:#070c0b;border:1px solid #496052;border-radius:12px}
p{color:#c3c8b8;line-height:1.5}
</style></head><body><main><small>Wildbound · Gameplay</small>
<h1>Flame Skull &amp; Lich Treasure</h1>
<video controls playsinline preload="metadata" poster="" src="video.mp4">Your browser does not support video playback.</video>
<p>Nighttime cemetery boss fight, buried treasure, and the Broken Phylactery.</p>
</main></body></html>`;

const server = http.createServer((req, res) => {
  const route = (req.url || '').split('?')[0];
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return; }
  if (route === pagePath) {
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8', 'Content-Length':Buffer.byteLength(html)});
    res.end(req.method === 'HEAD' ? undefined : html); return;
  }
  if (route !== pagePath + 'video.mp4') { res.writeHead(404); res.end(); return; }
  const headers = {'Content-Type':'video/mp4', 'Accept-Ranges':'bytes'};
  let start = 0, end = size - 1, status = 200;
  if (req.headers.range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (!match || (!match[1] && !match[2])) { res.writeHead(416, {'Content-Range':'bytes */' + size}); res.end(); return; }
    if (!match[1]) start = Math.max(0, size - Number(match[2]));
    else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
    if (start > end || start >= size) { res.writeHead(416, {'Content-Range':'bytes */' + size}); res.end(); return; }
    status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = end - start + 1;
  res.writeHead(status, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  const stream = fs.createReadStream(video, {start, end});
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
});
server.listen(port, host, () => console.log(`http://${host}:${port}${pagePath}`));
