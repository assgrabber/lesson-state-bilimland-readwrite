const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

function proxyRequest(method, targetUrl, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(targetUrl);
    const headers = {};
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = body.length;
    }

    const req = https.request(
      {
        hostname: u.hostname,
        port: 443,
        path: u.pathname + u.search,
        method,
        headers
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode || 500,
            contentType: res.headers['content-type'] || 'text/plain',
            body: Buffer.concat(chunks)
          });
        });
      }
    );

    req.on('error', reject);
    if (method === 'POST' && body.length > 0) {
      req.write(body);
    }
    req.end();
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === '/' || url.pathname === '/index.html') {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }

  if (url.pathname === '/api/state') {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      return res.end();
    }

    if (req.method !== 'POST' && req.method !== 'GET') {
      res.writeHead(405, { 'Content-Type': 'text/plain' });
      return res.end('Method Not Allowed');
    }

    const name = (url.searchParams.get('name') || '').trim();
    if (!name) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      return res.end('Missing name');
    }

    const chunks = [];
    if (req.method === 'POST') {
      for await (const chunk of req) {
        chunks.push(chunk);
      }
    }
    const body = Buffer.concat(chunks);
    const encodedName = name.split('/').map(encodeURIComponent).join('/');
    const targetUrl = 'https://lesson-state-service.bilimland.kz/v1/state/' + encodedName;

    try {
      const upstream = await proxyRequest(req.method, targetUrl, body);
      res.writeHead(upstream.status, {
        'Content-Type': upstream.contentType
      });
      return res.end(upstream.body);
    } catch (err) {
      res.writeHead(502, { 'Content-Type': 'text/plain' });
      return res.end('Proxy error: ' + err.message);
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});
