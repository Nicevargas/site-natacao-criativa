import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checarPermissao } from './permissoes.js';
import { isSupabaseConfigured, verifySupabaseAccessToken } from './supabaseAuth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const DATA_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'nc-data') : path.join(ROOT_DIR, 'data');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');
// Último recurso: chave sorteada a cada início do servidor (nunca um texto fixo no código)
const SEGREDO_DO_PROCESSO = crypto.randomBytes(32).toString('hex');

export const SESSION_COOKIE_NAME = 'nc_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

let resolveLocalUsers = () => [];
let onAccessDenied = () => {};

export function registerAccessDeniedHook(fn) {
  if (typeof fn === 'function') onAccessDenied = fn;
}

export function registerUsersResolver(fn) {
  if (typeof fn === 'function') {
    resolveLocalUsers = fn;
  }
}

function getSessionSecret() {
  if (process.env.ADMIN_SESSION_SECRET) {
    return process.env.ADMIN_SESSION_SECRET;
  }
  try {
    const dataDir = path.dirname(SECRET_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (fs.existsSync(SECRET_FILE)) {
      return fs.readFileSync(SECRET_FILE, 'utf8').trim();
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return SEGREDO_DO_PROCESSO;
  }
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(password), salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createSessionToken(user) {
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    authProvider: user.authProvider || 'local',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

// Tokens de outras áreas (ex.: contas do site). Assinados com o mesmo segredo, mas com um "escopo" dentro da assinatura:
// um token de conta nunca vale como sessão do painel, e o do painel nunca vale como conta.
export function criarTokenDeEscopo(escopo, dados, ttlMs) {
  const encoded = Buffer.from(JSON.stringify({ ...dados, exp: Date.now() + ttlMs }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(`${escopo}.${encoded}`).digest('base64url');
  return `${encoded}.${sig}`;
}
export function lerTokenDeEscopo(escopo, token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const esperado = crypto.createHmac('sha256', getSessionSecret()).update(`${escopo}.${encoded}`).digest('base64url');
  const a = Buffer.from(String(sig)), b = Buffer.from(esperado);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    return p.exp && Date.now() <= p.exp ? p : null;
  } catch { return null; }
}

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

export function extractSessionFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) return verified;
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  }
  return null;
}

// Confere, a cada pedido, se a pessoa ainda existe, está ativa e qual é o papel ATUAL
// (a sessão dura 7 dias; sem isso, quem foi desativado ou rebaixado continuaria com o poder antigo).
function liberar(req, res, next, pessoa) {
  let atual = pessoa;
  try {
    const achado = (resolveLocalUsers() || []).find(
      (u) => u.id === pessoa.sub || (u.email && pessoa.email && u.email.toLowerCase() === pessoa.email.toLowerCase())
    );
    if (achado) {
      if (achado.active === false) {
        return res.status(401).json({
          error: 'Este acesso foi desativado. Fale com o administrador.',
          code: 'UNAUTHORIZED',
        });
      }
      atual = { ...pessoa, role: achado.role || pessoa.role };
    }
  } catch {
    // se a lista não carregar, vale o papel da sessão
  }
  const veredito = checarPermissao(atual.role, req.method, req.originalUrl || req.url);
  if (!veredito.ok) {
    try {
      onAccessDenied(atual, req, veredito.motivo);
    } catch {
      // registro é só informação
    }
    return res.status(403).json({ error: veredito.motivo, code: 'FORBIDDEN' });
  }
  req.adminUser = atual;
  return next();
}

export async function requireAdmin(req, res, next) {
  const session = extractSessionFromRequest(req);
  if (session) {
    return liberar(req, res, next, session);
  }

  // Also allow direct Supabase JWT Bearer tokens when Supabase Auth is configured
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ') && isSupabaseConfigured()) {
    const token = authHeader.slice(7).trim();
    try {
      const localUsers = resolveLocalUsers();
      const result = await verifySupabaseAccessToken(token, localUsers);
      if (result.authorized && result.user) {
        return liberar(req, res, next, {
          sub: result.user.id,
          email: result.user.email,
          name: result.user.name,
          role: result.user.role,
          authProvider: 'supabase',
        });
      }
      if (result.status === 403) {
        return res.status(403).json({
          error: result.error,
          code: 'FORBIDDEN',
        });
      }
    } catch {
      // Fall through to 401
    }
  }

  return res.status(401).json({
    error: 'Sessão administrativa expirada ou não autenticada.',
    code: 'UNAUTHORIZED',
  });
}
