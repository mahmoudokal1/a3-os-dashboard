import crypto from 'node:crypto';

export const SESSION_COOKIE = 'a3_session';
const SESSION_DURATION_SECONDS = 12 * 60 * 60;

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

export function constantTimeTextEqual(left, right) {
  const leftHash = crypto.createHash('sha256').update(String(left)).digest();
  const rightHash = crypto.createHash('sha256').update(String(right)).digest();
  return crypto.timingSafeEqual(leftHash, rightHash);
}

export function createSessionCookie() {
  const secret = requireEnv('A3_SESSION_SECRET');
  const expires = Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS;
  const nonce = crypto.randomBytes(18).toString('hex');
  const payload = `${expires}.${nonce}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const token = `${payload}.${signature}`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

  return `${SESSION_COOKIE}=${token}; HttpOnly${secure}; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION_SECONDS}`;
}

export function clearSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly${secure}; SameSite=Strict; Path=/; Max-Age=0`;
}

function parseCookies(header = '') {
  return header.split(';').reduce((cookies, item) => {
    const separator = item.indexOf('=');
    if (separator === -1) return cookies;
    const key = item.slice(0, separator).trim();
    const value = item.slice(separator + 1).trim();
    if (key) cookies[key] = value;
    return cookies;
  }, {});
}

export function hasValidSession(request) {
  const token = parseCookies(request.headers.cookie || '')[SESSION_COOKIE];
  if (!token) return false;

  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [expiresText, nonce, signature] = parts;
  const expires = Number(expiresText);
  if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return false;
  if (!/^[a-f0-9]{36}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(signature)) return false;

  const secret = requireEnv('A3_SESSION_SECRET');
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${expiresText}.${nonce}`)
    .digest('hex');

  return constantTimeTextEqual(expected, signature);
}

export function createAppsScriptEnvelope(requestObject) {
  const secret = requireEnv('A3_API_SECRET');
  const timestamp = String(Date.now());
  const nonce = crypto.randomUUID();
  const requestJson = JSON.stringify(requestObject);
  const message = `${timestamp}.${nonce}.${requestJson}`;
  const signature = crypto.createHmac('sha256', secret).update(message).digest('hex');

  return { timestamp, nonce, signature, requestJson };
}

export function getAppsScriptUrl() {
  const url = requireEnv('A3_APPS_SCRIPT_URL');
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(url)) {
    throw new Error('A3_APPS_SCRIPT_URL must be the deployed Apps Script /exec URL.');
  }
  return url;
}

export function sendJson(response, status, payload) {
  response.status(status);
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(payload));
}
