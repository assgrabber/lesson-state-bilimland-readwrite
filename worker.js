const HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>state poster</title>
</head>
<body>
  <div style="color: grey; font-size: 12px;">
    https://lesson-state-service.bilimland.kz/v1/state/<span id="preview"></span>
  </div>
  <input type="text" id="name" placeholder="name after state/">
  <br><br>
  <textarea id="body" rows="12" cols="50" placeholder='{"key": "value"}'></textarea>
  <br><br>
  <button type="button" onclick="send(false)">POST</button>
  <button type="button" onclick="send(true)">POST direct</button>
  <pre id="out"></pre>

  <script>
    const base = 'https://lesson-state-service.bilimland.kz/v1/state/';
    const nameEl = document.getElementById('name');
    const bodyEl = document.getElementById('body');
    const previewEl = document.getElementById('preview');
    const outEl = document.getElementById('out');

    nameEl.addEventListener('input', () => {
      previewEl.textContent = nameEl.value;
    });

    async function send(direct) {
      const name = nameEl.value.trim();
      if (!name) {
        outEl.textContent = 'enter name after state/';
        return;
      }

      const payload = bodyEl.value;
      const url = direct
        ? base + encodeURIComponent(name)
        : '/api/state?name=' + encodeURIComponent(name);

      outEl.textContent = 'sending...';

      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload
        });
        const text = await res.text();
        outEl.textContent = res.status + ' ' + res.statusText + '\\n\\n' + text;
      } catch (err) {
        outEl.textContent = 'error: ' + err.message;
      }
    }
  </script>
</body>
</html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(HTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }

    if (url.pathname === '/api/state') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
          }
        });
      }

      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
      }

      const name = (url.searchParams.get('name') || '').trim();
      if (!name) {
        return new Response('Missing name', { status: 400 });
      }

      const body = await request.arrayBuffer();
      const upstream = await fetch(
        'https://lesson-state-service.bilimland.kz/v1/state/' + encodeURIComponent(name),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body
        }
      );

      const text = await upstream.text();
      return new Response(text, {
        status: upstream.status,
        headers: {
          'Content-Type': upstream.headers.get('content-type') || 'text/plain',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    return new Response('Not Found', { status: 404 });
  }
};
