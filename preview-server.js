'use strict';

/**
 * Lightweight local Node preview server for AI Studio's port 3000 container
 * (where PHP runtime is unavailable). On Hostinger Shared Hosting, Apache/PHP
 * serves index.php, api/*.php, and includes/*.php directly instead.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const STORE_PATH = '/tmp/arjen_preview_store.json';
const SESSION_SECRET = process.env.TOTP_ENCRYPTION_KEY || 'arjen-preview-local-secret-key';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function loadStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    }
  } catch (e) {}
  return {
    users: {},
    totp: {},
    workspaces: {},
    publicCards: {},
    publicShortUrls: {},
  };
}

function saveStore(store) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store), 'utf8');
  } catch (e) {}
}

let store = loadStore();

function b64urlEncode(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str) {
  let padded = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4) padded += '=';
  return Buffer.from(padded, 'base64');
}

function signToken(payload) {
  const data = b64urlEncode(JSON.stringify(payload));
  const sig = b64urlEncode(crypto.createHmac('sha256', SESSION_SECRET).update(data).digest());
  return data + '.' + sig;
}

function verifyToken(token, expectedType) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expectedSig = b64urlEncode(crypto.createHmac('sha256', SESSION_SECRET).update(parts[0]).digest());
  if (parts[1].length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(parts[1]), Buffer.from(expectedSig))) return null;
  try {
    const payload = JSON.parse(b64urlDecode(parts[0]).toString('utf8'));
    if (expectedType && payload.type !== expectedType) return null;
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return salt + ':' + hash;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const derived = crypto.scryptSync(password, parts[0], 64);
  const target = Buffer.from(parts[1], 'hex');
  if (derived.length !== target.length) return false;
  return crypto.timingSafeEqual(derived, target);
}

const BASE32_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(buf) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHA[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHA[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(str) {
  const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHA.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function verifyTotp(secretBase32, code) {
  if (!/^\d{6}$/.test(code)) return { valid: false, step: null };
  const key = base32Decode(secretBase32);
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  for (let offset = -1; offset <= 1; offset++) {
    const step = currentStep + offset;
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64BE(BigInt(step));
    const hmac = crypto.createHmac('sha1', key).update(buf).digest();
    const off = hmac[hmac.length - 1] & 0x0f;
    const bin =
      ((hmac[off] & 0x7f) << 24) |
      ((hmac[off + 1] & 0xff) << 16) |
      ((hmac[off + 2] & 0xff) << 8) |
      (hmac[off + 3] & 0xff);
    const otp = String(bin % 1000000).padStart(6, '0');
    if (otp === code) return { valid: true, step };
  }
  return { valid: false, step: null };
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  });
  return out;
}

function setAuthCookie(res, token) {
  res.setHeader(
    'Set-Cookie',
    'arjen_auth=' + encodeURIComponent(token) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + 7 * 86400
  );
}

function clearAuthCookie(res) {
  res.setHeader('Set-Cookie', 'arjen_auth=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

function resolveUser(req) {
  const cookies = parseCookies(req);
  const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const token = bearer || cookies.arjen_auth || '';
  const claims = verifyToken(token, 'session');
  if (!claims) return null;
  const user = store.users[claims.uid];
  if (!user) return null;
  if (Number(claims.pwdAt) < Number(user.passwordUpdatedAt)) return null;
  const totp = store.totp[user.uid];
  const twoFactorVerified = !totp || !totp.enabled || Boolean(claims.twoFactorVerified);
  return Object.assign({}, user, { twoFactorVerified });
}

function escHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003C')
    .replace(/>/g, '\\u003E')
    .replace(/&/g, '\\u0026')
    .replace(/'/g, '\\u0027');
}

function sanitizeSlug(raw, fallback) {
  const clean = String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return clean.length >= 3 ? clean : (fallback || 'arjen-card');
}

function defaultWorkspace(user) {
  const slug = sanitizeSlug(user.displayName || user.email.split('@')[0], 'user-' + user.uid.slice(0, 6));
  return {
    metrics: { qrGenerated: 0, linksShortened: 0, signaturesCreated: 0, logosDownloaded: 0 },
    qrHistory: [],
    shortLinks: [],
    signatureProfile: {
      fullName: user.displayName || '',
      jobTitle: '',
      department: '',
      contactNumber: '',
      email: user.email || '',
      company: '',
      address: '',
    },
    employeeProfile: {
      fullName: user.displayName || '',
      jobTitle: '',
      department: '',
      company: '',
      officeLocation: '',
      email: user.email || '',
      mobilePhone: '',
      workPhone: '',
      website: '',
      bio: '',
      linkedinUrl: '',
      facebookUrl: '',
      viberNumber: '',
      whatsappNumber: '',
      avatarUrl: user.photoURL || '',
      bannerUrl: '/assets/default-card-banner.jpg',
      bannerPosition: '50% 50%',
      bannerAnimation: 'slice-kenburns',
      cardSlug: slug,
      cardTheme: 'classic-blue',
      accentColor: '#0054A6',
      cardPublished: true,
    },
    activity: [],
  };
}

function assetUrl(relPath) {
  const clean = '/' + String(relPath || '').replace(/^\/+/, '');
  try {
    const full = path.join(ROOT, clean);
    const ver = Math.floor(fs.statSync(full).mtimeMs);
    return clean + '?v=' + ver;
  } catch (e) {
    return clean + '?v=1';
  }
}

function renderHead(title, desc) {
  return (
    '<!doctype html><html lang="en"><head><meta charset="UTF-8" />' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />' +
    '<title>' + escHtml(title) + '</title>' +
    '<meta name="description" content="' + escHtml(desc) + '" />' +
    '<link rel="icon" type="image/jpeg" href="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" />' +
    '<link rel="preconnect" href="https://fonts.googleapis.com" />' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />' +
    '<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;700&family=JetBrains+Mono:wght@400;500;600&family=Manrope:wght@500;700&family=Outfit:wght@500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />' +
    '<link rel="stylesheet" href="' + assetUrl('/assets/css/app.css') + '" />' +
    '<script>(function(){try{if(localStorage.getItem("arjen_plus_theme_v1")==="dark")document.documentElement.classList.add("dark");}catch(e){}})();</script>' +
    '</head>'
  );
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) raw = raw.slice(0, 2 * 1024 * 1024);
    });
    req.on('end', () => {
      try {
        resolve(raw.trim() ? JSON.parse(raw) : {});
      } catch (e) {
        resolve({});
      }
    });
  });
}

function getTotpSummary(uid) {
  const row = store.totp[uid];
  return {
    enabled: Boolean(row && row.enabled),
    backupCodesRemaining: row && Array.isArray(row.backupHashes) ? row.backupHashes.length : 0,
    serverEncrypted: true,
    enrolledAt: row && row.enrolledAt ? row.enrolledAt : undefined,
    lastVerifiedAt: row && row.lastVerifiedAt ? row.lastVerifiedAt : undefined,
  };
}

async function handleApi(req, res, pathname, query) {
  const method = req.method.toUpperCase();
  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readJsonBody(req) : {};
  const route = pathname.replace(/^\/api/, '') || '/';

  if (method === 'GET' && route === '/health') {
    return sendJson(res, 200, { status: 'ok', runtime: 'node-preview', productionRuntime: 'php' });
  }

  if (method === 'POST' && route === '/auth/register') {
    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
    const password = String(body.password || '');
    if (!fullName) return sendJson(res, 400, { error: 'Please enter your full name.' });
    if (!email || !email.includes('@')) return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    if (password.length < 8) return sendJson(res, 400, { error: 'Password must be between 8 and 128 characters.' });
    const existing = Object.values(store.users).find((u) => u.email === email);
    if (existing) return sendJson(res, 409, { error: 'An account with this email already exists.' });
    const uid = crypto.randomUUID();
    const passwordUpdatedAt = Date.now();
    store.users[uid] = {
      uid,
      email,
      displayName: fullName,
      photoURL: '',
      passwordHash: hashPassword(password),
      passwordUpdatedAt,
      emailVerified: false,
      hasPassword: true,
    };
    saveStore(store);
    const token = signToken({ type: 'session', uid, pwdAt: passwordUpdatedAt, twoFactorVerified: true, exp: Math.floor(Date.now() / 1000) + 7 * 86400 });
    setAuthCookie(res, token);
    return sendJson(res, 201, {
      user: { uid, email, displayName: fullName, photoURL: '', emailVerified: false, hasPassword: true },
      totpStatus: getTotpSummary(uid),
    });
  }

  if (method === 'POST' && route === '/auth/login') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = Object.values(store.users).find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return sendJson(res, 401, { error: 'Incorrect email or password.' });
    }
    const totpStatus = getTotpSummary(user.uid);
    const token = signToken({
      type: 'session',
      uid: user.uid,
      pwdAt: user.passwordUpdatedAt,
      twoFactorVerified: !totpStatus.enabled,
      exp: Math.floor(Date.now() / 1000) + 7 * 86400,
    });
    setAuthCookie(res, token);
    return sendJson(res, 200, {
      user: { uid: user.uid, email: user.email, displayName: user.displayName, photoURL: user.photoURL || '', emailVerified: false, hasPassword: true },
      totpStatus,
    });
  }

  if (method === 'POST' && route === '/auth/logout') {
    clearAuthCookie(res);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'POST' && route === '/auth/forgot-password') {
    return sendJson(res, 200, { ok: true, message: 'Password reset emails require outbound SMTP on your Hostinger server.' });
  }

  const caller = resolveUser(req);
  if (!caller) return sendJson(res, 401, { error: 'Sign in required.' });

  if (method === 'POST' && route === '/auth/totp/verify') {
    const row = store.totp[caller.uid];
    if (!row || !row.enabled) return sendJson(res, 404, { error: 'Authenticator is not enabled.' });
    const code = String(body.code || '').trim();
    const check = verifyTotp(row.secret, code);
    let ok = check.valid;
    if (!ok && /^[A-Z0-9]{4}-?[A-Z0-9]{4}$/i.test(code)) {
      const norm = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const idx = (row.backupHashes || []).findIndex((h) => verifyPassword(norm, h));
      if (idx > -1) {
        row.backupHashes.splice(idx, 1);
        ok = true;
      }
    }
    if (!ok) return sendJson(res, 401, { error: 'Invalid authenticator or backup code.' });
    row.lastVerifiedAt = new Date().toISOString();
    saveStore(store);
    const token = signToken({ type: 'session', uid: caller.uid, pwdAt: caller.passwordUpdatedAt, twoFactorVerified: true, exp: Math.floor(Date.now() / 1000) + 7 * 86400 });
    setAuthCookie(res, token);
    return sendJson(res, 200, { verified: true, backupCodesRemaining: (row.backupHashes || []).length });
  }

  if (!caller.twoFactorVerified) {
    return sendJson(res, 403, { code: 'TOTP_REQUIRED', error: 'Two-factor verification required.' });
  }

  if (method === 'POST' && route === '/auth/change-password') {
    const cur = String(body.currentPassword || '');
    const next = String(body.newPassword || '');
    if (!verifyPassword(cur, caller.passwordHash)) return sendJson(res, 401, { error: 'Current password is incorrect.' });
    if (next.length < 8) return sendJson(res, 400, { error: 'New password must be at least 8 characters.' });
    caller.passwordHash = hashPassword(next);
    caller.passwordUpdatedAt = Date.now();
    store.users[caller.uid] = caller;
    saveStore(store);
    const token = signToken({ type: 'session', uid: caller.uid, pwdAt: caller.passwordUpdatedAt, twoFactorVerified: true, exp: Math.floor(Date.now() / 1000) + 7 * 86400 });
    setAuthCookie(res, token);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'POST' && route === '/auth/totp/setup') {
    const secret = base32Encode(crypto.randomBytes(20));
    const otpauthUrl = 'otpauth://totp/ArJen%20Plus:' + encodeURIComponent(caller.email) + '?secret=' + secret + '&issuer=ArJen%20Plus&algorithm=SHA1&digits=6&period=30';
    const setupToken = signToken({ type: 'totp-setup', uid: caller.uid, secret, exp: Math.floor(Date.now() / 1000) + 600 });
    return sendJson(res, 200, { otpauthUrl, manualKey: secret, setupToken, serverEncrypted: true });
  }

  if (method === 'POST' && route === '/auth/totp/confirm') {
    const claims = verifyToken(body.setupToken, 'totp-setup');
    if (!claims || claims.uid !== caller.uid) return sendJson(res, 400, { error: 'Setup expired. Generate a new QR code.' });
    const check = verifyTotp(claims.secret, String(body.code || '').trim());
    if (!check.valid) return sendJson(res, 400, { error: 'Invalid 6-digit code.' });
    const codes = Array.from({ length: 8 }, () => {
      const s = crypto.randomBytes(4).toString('hex').toUpperCase();
      return s.slice(0, 4) + '-' + s.slice(4, 8);
    });
    const nowIso = new Date().toISOString();
    store.totp[caller.uid] = {
      enabled: true,
      secret: claims.secret,
      backupHashes: codes.map((c) => hashPassword(c.replace(/-/g, ''))),
      enrolledAt: nowIso,
      lastVerifiedAt: nowIso,
    };
    saveStore(store);
    return sendJson(res, 200, { verified: true, backupCodes: codes, status: getTotpSummary(caller.uid) });
  }

  if (method === 'POST' && route === '/auth/totp/regenerate-backups') {
    const row = store.totp[caller.uid];
    if (!row || !row.enabled) return sendJson(res, 404, { error: '2FA not enabled.' });
    const check = verifyTotp(row.secret, String(body.code || '').trim());
    if (!check.valid) return sendJson(res, 401, { error: 'Invalid 6-digit code.' });
    const codes = Array.from({ length: 8 }, () => {
      const s = crypto.randomBytes(4).toString('hex').toUpperCase();
      return s.slice(0, 4) + '-' + s.slice(4, 8);
    });
    row.backupHashes = codes.map((c) => hashPassword(c.replace(/-/g, '')));
    saveStore(store);
    return sendJson(res, 200, { backupCodes: codes, backupCodesRemaining: 8 });
  }

  if (method === 'POST' && route === '/auth/totp/disable') {
    delete store.totp[caller.uid];
    saveStore(store);
    return sendJson(res, 200, { disabled: true });
  }

  if (!store.workspaces[caller.uid]) {
    store.workspaces[caller.uid] = defaultWorkspace(caller);
    saveStore(store);
  }
  const ws = store.workspaces[caller.uid];

  if (method === 'GET' && route === '/workspace') {
    return sendJson(res, 200, ws);
  }

  if (method === 'PUT' && route === '/workspace/profile') {
    const next = Object.assign({}, ws.employeeProfile, body.profile || {});
    next.cardSlug = sanitizeSlug(next.cardSlug, ws.employeeProfile.cardSlug);
    if (store.publicCards[next.cardSlug] && store.publicCards[next.cardSlug].ownerId !== caller.uid) {
      return sendJson(res, 409, { error: 'The custom slug "' + next.cardSlug + '" is already taken.' });
    }
    if (body.previousSlug && body.previousSlug !== next.cardSlug && store.publicCards[body.previousSlug]?.ownerId === caller.uid) {
      delete store.publicCards[body.previousSlug];
    }
    ws.employeeProfile = next;
    store.publicCards[next.cardSlug] = Object.assign({}, next, { id: next.cardSlug, ownerId: caller.uid, isPublished: Boolean(next.cardPublished) });
    if (next.fullName) caller.displayName = next.fullName;
    saveStore(store);
    return sendJson(res, 200, next);
  }

  if (method === 'PUT' && route === '/workspace/signature') {
    ws.signatureProfile = Object.assign({}, ws.signatureProfile, body || {});
    saveStore(store);
    return sendJson(res, 200, ws.signatureProfile);
  }

  if (method === 'POST' && route === '/workspace/qr-presets') {
    ws.qrHistory = [body].concat((ws.qrHistory || []).filter((x) => x.id !== body.id)).slice(0, 15);
    saveStore(store);
    return sendJson(res, 200, body);
  }

  if (method === 'DELETE' && route.startsWith('/workspace/qr-presets/')) {
    const id = decodeURIComponent(route.replace('/workspace/qr-presets/', ''));
    ws.qrHistory = (ws.qrHistory || []).filter((x) => x.id !== id);
    saveStore(store);
    return sendJson(res, 200, { deleted: true });
  }

  if (method === 'GET' && route === '/workspace/short-urls/check') {
    const slug = sanitizeSlug(query.get('slug') || '', '');
    const existing = store.publicShortUrls[slug];
    return sendJson(res, 200, { available: !existing || existing.ownerId === caller.uid, normalizedSlug: slug });
  }

  if (method === 'POST' && route === '/workspace/short-urls') {
    const slug = sanitizeSlug(body.slug || '', crypto.randomBytes(3).toString('hex'));
    const existing = store.publicShortUrls[slug];
    if (existing && existing.ownerId !== caller.uid) {
      return sendJson(res, 409, { error: 'Slug already taken.' });
    }
    store.publicShortUrls[slug] = { ownerId: caller.uid, originalUrl: body.originalUrl, title: body.title || 'Short Link', isActive: true };
    saveStore(store);
    return sendJson(res, 200, { slug });
  }

  if (method === 'POST' && route === '/workspace/short-links') {
    ws.shortLinks = [body].concat((ws.shortLinks || []).filter((x) => x.id !== body.id));
    saveStore(store);
    return sendJson(res, 200, body);
  }

  if (method === 'PATCH' && route.startsWith('/workspace/short-links/')) {
    const id = decodeURIComponent(route.replace('/workspace/short-links/', ''));
    ws.shortLinks = (ws.shortLinks || []).map((item) => {
      if (item.id !== id) return item;
      const updated = Object.assign({}, item, body);
      if (item.provider === 'native' && store.publicShortUrls[item.slug]) {
        store.publicShortUrls[item.slug].originalUrl = updated.originalUrl;
        store.publicShortUrls[item.slug].title = updated.title;
        store.publicShortUrls[item.slug].isActive = updated.isActive !== false;
      }
      return updated;
    });
    saveStore(store);
    return sendJson(res, 200, body);
  }

  if (method === 'POST' && route.endsWith('/click') && route.startsWith('/workspace/short-links/')) {
    const id = decodeURIComponent(route.replace('/workspace/short-links/', '').replace(/\/click$/, ''));
    ws.shortLinks = (ws.shortLinks || []).map((x) => (x.id === id ? Object.assign({}, x, { clicks: (x.clicks || 0) + 1 }) : x));
    saveStore(store);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'DELETE' && route.startsWith('/workspace/short-links/')) {
    const id = decodeURIComponent(route.replace('/workspace/short-links/', ''));
    const target = (ws.shortLinks || []).find((x) => x.id === id);
    if (target && target.provider === 'native') delete store.publicShortUrls[target.slug];
    ws.shortLinks = (ws.shortLinks || []).filter((x) => x.id !== id);
    saveStore(store);
    return sendJson(res, 200, { deleted: true });
  }

  if (method === 'POST' && route === '/workspace/metrics/increment') {
    const k = body.metricKey;
    if (ws.metrics && k in ws.metrics) ws.metrics[k] += 1;
    saveStore(store);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'POST' && route === '/workspace/activity') {
    const entry = {
      id: 'act-' + Date.now(),
      tool: body.tool || 'qr',
      action: body.action || 'Action',
      detail: body.detail || '',
      timestamp: new Date().toISOString(),
    };
    ws.activity = [entry].concat(ws.activity || []).slice(0, 20);
    saveStore(store);
    return sendJson(res, 200, entry);
  }

  return sendJson(res, 404, { error: 'Not found.' });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url || '/', 'http://localhost:' + PORT);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.searchParams;

  if (pathname.startsWith('/api')) {
    return handleApi(req, res, pathname, query);
  }

  if (pathname.startsWith('/assets/')) {
    const safeRel = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    const full = path.join(ROOT, safeRel);
    if (full.startsWith(path.join(ROOT, 'assets')) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      return fs.createReadStream(full).pipe(res);
    }
    res.writeHead(404);
    return res.end('Not Found');
  }

  // Short link preview (?u=, ?s=, /r/<slug>)
  const rMatch = pathname.match(/^\/r\/([a-zA-Z0-9-]{1,64})\/?$/);
  if (query.get('u') || query.get('s') || rMatch) {
    let target = '';
    if (query.get('u')) {
      try {
        const dec = b64urlDecode(query.get('u')).toString('utf8');
        if (/^https?:\/\//i.test(dec)) target = dec;
      } catch (e) {}
    } else {
      const slug = (query.get('s') || rMatch[1] || '').toLowerCase();
      const row = store.publicShortUrls[slug];
      if (row && row.isActive !== false && /^https?:\/\//i.test(row.originalUrl)) {
        target = row.originalUrl;
      }
    }
    res.writeHead(target ? 302 : 404, target ? { Location: target } : { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(target ? '' : renderHead('Short Link Not Found · ArJen Plus', '') + '<body class="p-8 font-sans"><h1>Short link not found</h1><a href="/">Return to ArJen Plus</a></body></html>');
  }

  // Public card preview (?card=<slug>)
  if (query.get('card')) {
    const slug = query.get('card').toLowerCase().trim();
    const caller = resolveUser(req);
    const card = store.publicCards[slug];
    const allowed = card && (card.isPublished || (caller && caller.uid === card.ownerId));
    res.writeHead(allowed ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (!allowed) {
      return res.end(renderHead('Card Not Found · ArJen Plus', '') + '<body class="min-h-screen flex items-center justify-center bg-[#04152d] text-white"><div class="text-center space-y-3"><h1 class="text-lg font-bold">Digital Business Card Not Found</h1><a href="/" class="inline-block px-4 py-2 bg-[#0054A6] rounded-md text-xs font-semibold">Open ArJen Plus</a></div></body></html>');
    }
    return res.end(
      renderHead((card.fullName || 'Digital Business Card') + ' · ArJen Plus', '') +
      '<body class="bg-[#04152d] text-slate-900 antialiased"><div class="relative min-h-dvh w-full overflow-hidden bg-[#04152d] px-3 py-3 sm:px-6 sm:py-5 flex flex-col items-center justify-between gap-3"><canvas id="public-bg-canvas" class="absolute inset-0 z-0 w-full h-full pointer-events-none"></canvas><div id="public-card-mount" class="relative z-10 w-full max-w-[400px] sm:max-w-[460px] flex-1 flex items-center justify-center"></div><footer class="relative z-10 text-[11px] text-white/75">Digital Business Card · <span class="font-semibold text-white">ArJen Plus</span></footer></div>' +
      '<script src="' + assetUrl('/assets/js/vendor/qrcode.min.js') + '"></script>' +
      '<script src="' + assetUrl('/assets/js/app-utils.js') + '"></script>' +
      '<script src="' + assetUrl('/assets/js/banner-effects.js') + '"></script>' +
      '<script src="' + assetUrl('/assets/js/card-modal.js') + '"></script>' +
      '<script>(function(){var card=' + safeJsonForScript(card) + ';var bg=document.getElementById("public-bg-canvas");if(bg&&window.ArJenEffects)window.ArJenEffects.mountCardBackground(bg,{cardTheme:card.cardTheme,accentColor:card.accentColor});var m=document.getElementById("public-card-mount");if(m&&window.ArJenCardUI){m.innerHTML=window.ArJenCardUI.renderCardPreviewHtml(card,{fitViewport:true,showShare:true});window.ArJenCardUI.mountCardPreviewEffects(m,card);var b=m.querySelector("[data-action=open-card-share]");if(b)b.addEventListener("click",function(){window.ArJenCardUI.openShareCardModal(card,"link");});}})();</script></body></html>'
    );
  }

  // Workspace HTML shell
  const currentUser = resolveUser(req);
  const boot = {
    user: currentUser
      ? { uid: currentUser.uid, email: currentUser.email, displayName: currentUser.displayName, photoURL: currentUser.photoURL || '', emailVerified: false, hasPassword: true }
      : null,
    totpStatus: currentUser ? getTotpSummary(currentUser.uid) : { enabled: false, backupCodesRemaining: 0, serverEncrypted: true },
    twoFactorVerified: currentUser ? Boolean(currentUser.twoFactorVerified) : false,
  };

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(
    renderHead('ArJen Plus', 'Digital business cards, QR code generator, custom URL shortener, and email signature builder.') +
    '<body class="bg-[#f4f6f9] dark:bg-[#0d1117] text-slate-900 dark:text-slate-100 antialiased">' +
    '<div id="app-root" class="min-h-screen flex items-center justify-center"></div>' +
    '<script>window.__ARJEN_BOOT__=' + safeJsonForScript(boot) + ';</script>' +
    '<script src="' + assetUrl('/assets/js/vendor/qrcode.min.js') + '"></script>' +
    '<script src="' + assetUrl('/assets/js/app-utils.js') + '"></script>' +
    '<script src="' + assetUrl('/assets/js/banner-effects.js') + '"></script>' +
    '<script src="' + assetUrl('/assets/js/card-modal.js') + '"></script>' +
    '<script src="' + assetUrl('/assets/js/workspace-tools.js') + '"></script>' +
    '<script src="' + assetUrl('/assets/js/app.js') + '"></script>' +
    '</body></html>'
  );
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('ArJen Plus preview server listening on port ' + PORT);
});
