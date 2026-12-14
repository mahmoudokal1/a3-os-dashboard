import {
  createAppsScriptEnvelope,
  getAppsScriptUrl,
  hasValidSession,
  sendJson
} from './_security.js';

const ALLOWED_ACTIONS = new Set([
  'health',
  'dashboard.overview',
  'orders.list',
  'orders.live', 'orders.detail', 'orders.update', 'orders.fulfillment', 'orders.cancel', 'orders.paid', 'orders.job',
  'sync.status',
  'sync.orders',
  'sync.catalog'
]);

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return sendJson(response, 405, { ok: false, error: 'Method not allowed.' });
  }

  try {
    if (!hasValidSession(request)) {
      return sendJson(response, 401, { ok: false, error: 'Authentication required.' });
    }

    const action = String(request.body?.action || '');
    const payload = request.body?.payload && typeof request.body.payload === 'object'
      ? request.body.payload
      : {};

    if (!ALLOWED_ACTIONS.has(action)) {
      return sendJson(response, 400, { ok: false, error: 'Unsupported action.' });
    }

    const envelope = createAppsScriptEnvelope({ action, payload });
    const upstream = await fetch(getAppsScriptUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(envelope),
      redirect: 'follow',
      signal: AbortSignal.timeout(60000)
    });

    const text = await upstream.text();
    let result;
    try {
      result = JSON.parse(text);
    } catch {
      throw new Error('Apps Script returned a non-JSON response.');
    }

    if (!result.ok) {
      return sendJson(response, 502, {
        ok: false,
        error: result.error?.message || 'A3 OS backend rejected the request.',
        code: result.error?.code || 'UPSTREAM_ERROR'
      });
    }

    return sendJson(response, 200, { ok: true, data: result.data });
  } catch (error) {
    console.error('A3 proxy error:', error);
    return sendJson(response, 500, { ok: false, error: 'The dashboard service is temporarily unavailable.' });
  }
}
