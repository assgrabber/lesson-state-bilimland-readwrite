exports.handler = async function (event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: 'Method Not Allowed' };
  }

  const name = ((event.queryStringParameters && event.queryStringParameters.name) || '').trim();
  if (!name) {
    return { statusCode: 400, headers, body: 'Missing name' };
  }

  const targetUrl =
    'https://lesson-state-service.bilimland.kz/v1/state/' + encodeURIComponent(name);

  try {
    const upstream = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: event.body || ''
    });

    const text = await upstream.text();
    const ct = upstream.headers.get('content-type');
    if (ct) {
      headers['Content-Type'] = ct;
    }

    return {
      statusCode: upstream.status,
      headers,
      body: text
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers,
      body: 'Proxy error: ' + err.message
    };
  }
};
