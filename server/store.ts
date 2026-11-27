import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SEED_OPPORTUNITIES } from '../src/data/seedData.ts';
import type { Opportunity, VerificationHistoryEntry } from '../src/types/motiva.ts';
import { isOpportunityExpired } from '../src/utils/expiry.ts';
import { isValidHttpUrl } from '../src/utils/validation.ts';

// Ephemeral fallback signing key when SESSION_SECRET env var is unset
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || EPHEMERAL_SECRET;
}

// In-memory store initialized with demonstration records
let opportunitiesStore: Opportunity[] = SEED_OPPORTUNITIES.map((item) => ({
  ...item,
  verificationHistory: item.verificationHistory ? [...item.verificationHistory] : [],
}));

// Demo-mode first-run admin credential (scrypt hash + salt) when ADMIN_PASSCODE env var is unset
let claimedAdminHash: { salt: string; hash: string } | null = null;

export function isFirebaseConnectedConfigured(): boolean {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  return fs.existsSync(configPath);
}

export function getFirebasePublicConfig(): Record<string, unknown> | null {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf-8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getAdminAuthStatus() {
  const connected = isFirebaseConnectedConfigured();
  const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  return {
    mode: connected ? 'connected' : 'demo',
    requiresSetup: !connected && !envPasscodeSet && !claimedAdminHash,
    envPasscodeConfigured: envPasscodeSet,
  };
}

export function bootstrapDemoAdminPasscode(passcode: string): { ok: boolean; error?: string } {
  if (isFirebaseConnectedConfigured()) {
    return { ok: false, error: 'Demo login bootstrap is disabled when Firebase Connected Mode is active.' };
  }
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim()) {
    return { ok: false, error: 'Server ADMIN_PASSCODE is already configured via environment.' };
  }
  if (claimedAdminHash) {
    return { ok: false, error: 'Demonstration editor passcode has already been claimed for this server session.' };
  }
  if (!passcode || passcode.trim().length < 6) {
    return { ok: false, error: 'Choose an editor passcode of at least 6 characters.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode.trim(), salt, 64).toString('hex');
  claimedAdminHash = { salt, hash };
  return { ok: true };
}

export function verifyDemoAdminPasscode(passcode: string): boolean {
  if (isFirebaseConnectedConfigured()) return false;
  const candidate = passcode?.trim() || '';
  if (!candidate) return false;

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const a = Buffer.from(candidate);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  if (!claimedAdminHash) return false;
  const derived = crypto.scryptSync(candidate, claimedAdminHash.salt, 64);
  const stored = Buffer.from(claimedAdminHash.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function signEditorialSessionToken(editorId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      editorId,
      exp: Date.now() + 1000 * 60 * 60 * 8, // 8 hours
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyEditorialSessionToken(token: string): { valid: boolean; editorId?: string } {
  if (!token || !token.includes('.')) return { valid: false };
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return { valid: false };
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      editorId: string;
      exp: number;
    };
    if (Date.now() > decoded.exp) return { valid: false };
    return { valid: true, editorId: decoded.editorId };
  } catch {
    return { valid: false };
  }
}

export async function verifyFirebaseAdminBearer(idToken: string): Promise<{ valid: boolean; email?: string }> {
  const fbConfig = getFirebasePublicConfig();
  if (!fbConfig || typeof fbConfig.apiKey !== 'string') return { valid: false };
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return { valid: false };
    const data = (await res.json()) as { users?: Array<{ email?: string; emailVerified?: boolean }> };
    const email = data.users?.[0]?.email?.toLowerCase();
    if (!email) return { valid: false };

    const allowlist = (process.env.ADMIN_ALLOWED_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (allowlist.length === 0 || !allowlist.includes(email)) {
      return { valid: false };
    }
    return { valid: true, email };
  } catch {
    return { valid: false };
  }
}

export function listOpportunities(options: { includeUnpublished?: boolean; includeExpired?: boolean } = {}): {
  opportunities: Opportunity[];
  checkedAt: string;
} {
  const now = new Date();
  const filtered = opportunitiesStore.filter((opp) => {
    if (!options.includeUnpublished && opp.publicationStatus !== 'Published') {
      return false;
    }
    const expired = isOpportunityExpired(opp.deadline, opp.deadlineTimezone || 'Africa/Accra', now);
    if (!options.includeExpired && expired) {
      return false;
    }
    return true;
  });
  return {
    opportunities: filtered,
    checkedAt: now.toISOString(),
  };
}

export function getOpportunityById(id: string): Opportunity | undefined {
  return opportunitiesStore.find((o) => o.id === id);
}

export function validateOpportunityInput(payload: Partial<Opportunity>): string | null {
  if (!payload.title || payload.title.trim().length < 3) return 'Title is required (min 3 characters).';
  if (!payload.organisation || payload.organisation.trim().length < 2) return 'Organisation is required.';
  if (!payload.category) return 'Category is required.';
  if (!payload.country || !payload.location) return 'Country and location are required.';
  if (!payload.description || payload.description.trim().length < 15) return 'Description must be at least 15 characters.';
  if (!payload.deadline || !payload.deadline.trim()) return 'Deadline is required.';
  if (!payload.sourceName || !payload.sourceName.trim()) return 'Official source name is required.';
  if (!isValidHttpUrl(payload.sourceUrl)) return 'Official source URL must be a valid http(s) URL.';
  if (payload.applicationUrl && payload.applicationUrl.trim() && !isValidHttpUrl(payload.applicationUrl)) {
    return 'Official application URL must be a valid http(s) URL.';
  }
  return null;
}

export function createOpportunity(
  payload: Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt' | 'editorId'>,
  editorId: string
): Opportunity {
  const nowIso = new Date().toISOString();
  const id = `opp-${crypto.randomUUID().slice(0, 8)}`;
  const historyEntry: VerificationHistoryEntry = {
    id: `vh-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: nowIso,
    editorId,
    action: `Created (${payload.verificationStatus} / ${payload.publicationStatus})`,
    newStatus: payload.verificationStatus,
    notes: payload.editorialNotes,
  };

  const created: Opportunity = {
    ...payload,
    id,
    deadlineTimezone: payload.deadlineTimezone || 'Africa/Accra',
    dateDiscovered: payload.dateDiscovered || nowIso.slice(0, 10),
    lastCheckedAt: payload.lastCheckedAt || nowIso.slice(0, 10),
    verificationHistory: [historyEntry],
    createdAt: nowIso,
    updatedAt: nowIso,
    editorId,
  };
  opportunitiesStore = [created, ...opportunitiesStore];
  return created;
}

export function updateOpportunity(
  id: string,
  updates: Partial<Opportunity>,
  editorId: string,
  actionLabel?: string
): Opportunity | null {
  const index = opportunitiesStore.findIndex((o) => o.id === id);
  if (index === -1) return null;

  const existing = opportunitiesStore[index];
  const nowIso = new Date().toISOString();
  const historyEntry: VerificationHistoryEntry = {
    id: `vh-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: nowIso,
    editorId,
    action:
      actionLabel ||
      `Updated (${updates.verificationStatus || existing.verificationStatus} / ${
        updates.publicationStatus || existing.publicationStatus
      })`,
    previousStatus: `${existing.verificationStatus} · ${existing.publicationStatus}`,
    newStatus: `${updates.verificationStatus || existing.verificationStatus} · ${
      updates.publicationStatus || existing.publicationStatus
    }`,
    notes: updates.editorialNotes,
  };

  const updated: Opportunity = {
    ...existing,
    ...updates,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: nowIso,
    editorId,
    verificationHistory: [historyEntry, ...(existing.verificationHistory || [])],
  };

  opportunitiesStore[index] = updated;
  return updated;
}

export function deleteOpportunity(id: string): boolean {
  const before = opportunitiesStore.length;
  opportunitiesStore = opportunitiesStore.filter((o) => o.id !== id);
  return opportunitiesStore.length < before;
}
