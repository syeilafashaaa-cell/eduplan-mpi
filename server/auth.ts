import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { readDb, toSafeUser } from './store.ts';
import type { SafeUser, StoredUser, UserRole } from './types.ts';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SESSION_SECRET;
}

export function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecretHash(plain: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(plain, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function getEnvAdminCredentials(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? '';
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (email.length > 0 && password.length >= 8) {
    return { email, password };
  }
  return null;
}

export function getEffectiveAdminUser(): StoredUser | null {
  const envAdmin = getEnvAdminCredentials();
  if (envAdmin) {
    return {
      id: 'env-admin',
      email: envAdmin.email,
      displayName: 'Administrator Sistem',
      role: 'admin',
      passwordHash: '',
      active: true,
      emailVerified: true,
      approvalStatus: 'approved',
      tokenVersion: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
  }
  const db = readDb();
  return db.adminConfig.claimedAdmin;
}

export function isAdminConfigured(): boolean {
  return getEffectiveAdminUser() !== null;
}

interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  ver: number;
  iat: number;
  exp: number;
}

export function issueSessionToken(user: StoredUser): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    ver: user.tokenVersion,
    iat: nowSec,
    exp: nowSec + 60 * 60 * 12, // 12 hours
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

const revokedTokens = new Map<string, number>();

function pruneRevokedTokens(): void {
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [tok, exp] of revokedTokens.entries()) {
    if (exp < nowSec) {
      revokedTokens.delete(tok);
    }
  }
}

export function revokeSessionToken(token: string): void {
  const payload = verifySessionToken(token);
  if (payload) {
    revokedTokens.set(token, payload.exp);
    if (revokedTokens.size > 500) {
      pruneRevokedTokens();
    }
  }
}

export function verifySessionToken(token: string): TokenPayload | null {
  if (revokedTokens.has(token)) {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');

  if (!timingSafeEqualStrings(signature, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf-8')) as TokenPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed.sub || !parsed.email || !parsed.role || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp < nowSec) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  authUser?: SafeUser;
}

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan login terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesi login tidak valid atau telah berakhir. Silakan login ulang.' });
    return;
  }

  if (payload.role === 'admin') {
    const adminUser = getEffectiveAdminUser();
    if (!adminUser || adminUser.id !== payload.sub || adminUser.email !== payload.email) {
      res.status(401).json({ error: 'Sesi Admin tidak valid.' });
      return;
    }
    if (adminUser.tokenVersion !== payload.ver) {
      res.status(401).json({ error: 'Sesi Admin telah kedaluwarsa.' });
      return;
    }
    req.authUser = toSafeUser(adminUser);
    next();
    return;
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === payload.sub && u.email === payload.email);
  if (!user || !user.active || user.tokenVersion !== payload.ver || user.role !== payload.role) {
    res.status(401).json({ error: 'Akun tidak aktif atau sesi tidak lagi valid.' });
    return;
  }

  req.authUser = toSafeUser(user);
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({
        error: `Akses ditolak. Fitur ini khusus untuk peran ${allowedRoles.join(' / ').toUpperCase()}.`,
      });
      return;
    }
    next();
  };
}

export function isValidEmail(email: string): boolean {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function formatRoleLabel(role: UserRole): string {
  if (role === 'admin') return 'Admin';
  if (role === 'guru') return 'Guru';
  return 'Siswa';
}
