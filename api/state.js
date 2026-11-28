module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  const name = (req.query && req.query.name ? String(req.query.name) : '').trim();
  if (!name) {
    return res.status(400).send('Missing name');
  }

  const targetUrl =
    'https://lesson-state-service.bilimland.kz/v1/state/' + encodeURIComponent(name);

  let body;
  if (req.body === undefined || req.body === null) {
    body = '';
  } else if (typeof req.body === 'string') {
    body = req.body;
  } else if (Buffer.isBuffer(req.body)) {
    body = req.body.toString('utf8');
  } else {
    body = JSON.stringify(req.body);
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/json'
      },
      body
    });

    const text = await upstream.text();
    const ct = upstream.headers.get('content-type');
    if (ct) {
      res.setHeader('Content-Type', ct);
    }
    return res.status(upstream.status).send(text);
  } catch (err) {
    return res.status(502).send('Proxy error: ' + err.message);
  }
};
