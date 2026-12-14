import {
  constantTimeTextEqual,
  createSessionCookie,
  sendJson
} from './_security.js';

const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function clientKey(request) {
  return String(request.headers['x-forwarded-for'] || request.socket?.remoteAddress || 'unknown')
    .split(',')[0]
    .trim();
}

function isRateLimited(key) {
  const now = Date.now();
  const record = attempts.get(key);
  if (!record || now - record.startedAt > WINDOW_MS) {
    attempts.set(key, { startedAt: now, count: 0 });
    return false;
  }
  return record.count >= MAX_ATTEMPTS;
}

function recordFailure(key) {
  const record = attempts.get(key) || { startedAt: Date.now(), count: 0 };
  record.count += 1;
  attempts.set(key, record);
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return sendJson(response, 405, { ok: false, error: 'Method not allowed.' });
  }

  const key = clientKey(request);
  if (isRateLimited(key)) {
    return sendJson(response, 429, { ok: false, error: 'Too many attempts. Try again later.' });
  }

  const expected = process.env.A3_DASHBOARD_PASSWORD;
  const supplied = request.body?.password;

  if (!expected || typeof supplied !== 'string' || !constantTimeTextEqual(expected, supplied)) {
    recordFailure(key);
    return sendJson(response, 401, { ok: false, error: 'Invalid password.' });
  }

  attempts.delete(key);
  response.setHeader('Set-Cookie', createSessionCookie());
  return sendJson(response, 200, { ok: true });
}
