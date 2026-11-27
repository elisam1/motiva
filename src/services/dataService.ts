import { doc, getDoc, setDoc } from 'firebase/firestore';
import { SEED_OPPORTUNITIES } from '../data/seedData';
import type {
  Challenge,
  CreativeUserProfile,
  DataMode,
  DecodedOpportunity,
  GrowthStage,
  MatchRecommendation,
  Opportunity,
} from '../types/motiva';
import { isOpportunityActive } from '../utils/expiry';
import { getFirebaseRuntime } from './firebaseClient';

const STORAGE_KEYS = {
  PROFILE: 'motiva_demo_profile_v1',
  SAVED_IDS: 'motiva_demo_saved_ids_v1',
  RECENT_IDS: 'motiva_demo_recent_ids_v1',
  ACTIVE_CHALLENGES: 'motiva_demo_active_challenges_v1',
  CHALLENGE_CHECKLISTS: 'motiva_demo_challenge_checklists_v1',
  ELIGIBILITY_CHECKS: 'motiva_demo_eligibility_checks_v1',
  GROWTH_CHECKS: 'motiva_demo_growth_checks_v1',
  OPPORTUNITIES_CACHE: 'motiva_demo_opportunities_cache_v1',
};

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface PersistedUserState {
  profile: CreativeUserProfile | null;
  savedIds: string[];
  recentlyViewedIds: string[];
  activeChallengeIds: string[];
  challengeChecklists: Record<string, string[]>;
  eligibilityChecklistState: Record<string, Record<number, 'met' | 'confirm' | 'unmet'>>;
  growthChecklistState: Record<string, boolean>;
}

export function getDataMode(): DataMode {
  return getFirebaseRuntime().configured ? 'connected' : 'demo';
}

export async function fetchActiveOpportunities(): Promise<{
  opportunities: Opportunity[];
  checkedAt: string;
}> {
  try {
    const res = await fetch('/api/opportunities');
    if (!res.ok) throw new Error('Failed to load opportunities');
    const data = (await res.json()) as { opportunities: Opportunity[]; checkedAt: string };
    writeStorageJson(STORAGE_KEYS.OPPORTUNITIES_CACHE, data.opportunities);
    return {
      opportunities: data.opportunities.filter((o) => isOpportunityActive(o)),
      checkedAt: data.checkedAt,
    };
  } catch {
    const cached = readStorageJson<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES_CACHE, SEED_OPPORTUNITIES);
    return {
      opportunities: cached.filter((o) => isOpportunityActive(o)),
      checkedAt: new Date().toISOString(),
    };
  }
}

export async function fetchOpportunityById(id: string): Promise<Opportunity | null> {
  try {
    const res = await fetch(`/api/opportunities/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error('Not found');
    const data = (await res.json()) as { opportunity: Opportunity };
    return data.opportunity;
  } catch {
    const cached = readStorageJson<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES_CACHE, SEED_OPPORTUNITIES);
    return cached.find((o) => o.id === id) || SEED_OPPORTUNITIES.find((o) => o.id === id) || null;
  }
}

export async function loadUserState(uid?: string): Promise<PersistedUserState> {
  const runtime = getFirebaseRuntime();
  if (runtime.configured && runtime.db && uid) {
    try {
      const snap = await getDoc(doc(runtime.db, 'users', uid));
      if (snap.exists()) {
        const data = snap.data() as Partial<PersistedUserState>;
        return {
          profile: data.profile ?? null,
          savedIds: data.savedIds ?? [],
          recentlyViewedIds: data.recentlyViewedIds ?? [],
          activeChallengeIds: data.activeChallengeIds ?? [],
          challengeChecklists: data.challengeChecklists ?? {},
          eligibilityChecklistState: data.eligibilityChecklistState ?? {},
          growthChecklistState: data.growthChecklistState ?? {},
        };
      }
    } catch {
      // Fall back cleanly if user doc is not yet readable
    }
  }

  return {
    profile: readStorageJson<CreativeUserProfile | null>(STORAGE_KEYS.PROFILE, null),
    savedIds: readStorageJson<string[]>(STORAGE_KEYS.SAVED_IDS, []),
    recentlyViewedIds: readStorageJson<string[]>(STORAGE_KEYS.RECENT_IDS, []),
    activeChallengeIds: readStorageJson<string[]>(STORAGE_KEYS.ACTIVE_CHALLENGES, []),
    challengeChecklists: readStorageJson<Record<string, string[]>>(STORAGE_KEYS.CHALLENGE_CHECKLISTS, {}),
    eligibilityChecklistState: readStorageJson<Record<string, Record<number, 'met' | 'confirm' | 'unmet'>>>(
      STORAGE_KEYS.ELIGIBILITY_CHECKS,
      {}
    ),
    growthChecklistState: readStorageJson<Record<string, boolean>>(STORAGE_KEYS.GROWTH_CHECKS, {}),
  };
}

export async function saveUserState(state: PersistedUserState, uid?: string): Promise<void> {
  writeStorageJson(STORAGE_KEYS.PROFILE, state.profile);
  writeStorageJson(STORAGE_KEYS.SAVED_IDS, state.savedIds);
  writeStorageJson(STORAGE_KEYS.RECENT_IDS, state.recentlyViewedIds);
  writeStorageJson(STORAGE_KEYS.ACTIVE_CHALLENGES, state.activeChallengeIds);
  writeStorageJson(STORAGE_KEYS.CHALLENGE_CHECKLISTS, state.challengeChecklists);
  writeStorageJson(STORAGE_KEYS.ELIGIBILITY_CHECKS, state.eligibilityChecklistState);
  writeStorageJson(STORAGE_KEYS.GROWTH_CHECKS, state.growthChecklistState);

  const runtime = getFirebaseRuntime();
  if (runtime.configured && runtime.db && uid) {
    await setDoc(doc(runtime.db, 'users', uid), state, { merge: true });
  }
}

// AI API Clients
async function postJson<T>(url: string, body: unknown, token?: string): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function requestCreativeDnaSummary(input: {
  displayName?: string;
  disciplines: string[];
  approaches: string[];
  lookingFor: string[];
  experienceStage: string;
  participationLocations: string[];
  experienceDescription?: string;
  skills?: string[];
  interests?: string[];
  goals?: string[];
}) {
  return postJson<{ headline: string; summary: string; developmentDirections: string[] }>(
    '/api/ai/creative-dna-summary',
    input
  );
}

export async function requestOpportunityMatches(profile: CreativeUserProfile) {
  return postJson<{
    overview: string;
    recommendations: MatchRecommendation[];
    alternativeDirections: string[];
  }>('/api/ai/matchmaker', { profile });
}

export async function requestOpportunityDecode(
  opportunity: Opportunity,
  profile?: CreativeUserProfile | null
) {
  return postJson<DecodedOpportunity>('/api/ai/decode', {
    opportunityId: opportunity.id,
    opportunity,
    profile,
  });
}

export async function requestGrowthPathway(profile: CreativeUserProfile) {
  return postJson<{ disclaimer: string; stages: GrowthStage[] }>('/api/ai/growth-pathway', {
    profile,
  });
}

export async function requestPlaygroundBrainstorm(challenge: Challenge, userAngle?: string) {
  return postJson<{
    conceptSeed: string;
    visualOrSonicDirection: string;
    executionPlan: string[];
    constraintTip: string;
  }>('/api/ai/playground-brainstorm', { challenge, userAngle });
}

export async function streamAiEndpoint(
  url: string,
  body: unknown,
  onChunk: (chunk: string) => void
): Promise<string> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `AI request failed (${res.status})`);
  }

  if (!res.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      try {
        const parsed = JSON.parse(jsonStr) as { chunk?: string; done?: boolean; error?: string };
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.chunk) {
          accumulated += parsed.chunk;
          onChunk(accumulated);
        }
      } catch (e) {
        if (e instanceof Error && e.message !== 'Unexpected end of JSON input') {
          throw e;
        }
      }
    }
  }

  return accumulated;
}

// Editorial Admin API Helpers
export async function fetchAdminAuthStatus() {
  const res = await fetch('/api/admin/auth-status');
  return (await res.json()) as {
    mode: DataMode;
    requiresSetup: boolean;
    envPasscodeConfigured: boolean;
  };
}

export async function bootstrapAdminPasscode(passcode: string, editorName?: string) {
  return postJson<{ token: string; editorId: string }>('/api/admin/bootstrap', {
    passcode,
    editorName,
  });
}

export async function loginAdminDemo(passcode: string, editorName?: string) {
  return postJson<{ token: string; editorId: string }>('/api/admin/login', {
    passcode,
    editorName,
  });
}

export async function fetchAdminOpportunities(token: string) {
  const res = await fetch('/api/admin/opportunities', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { opportunities: Opportunity[]; checkedAt: string; error?: string };
  if (!res.ok) throw new Error(data.error || 'Failed to load editorial records.');
  return data;
}

export async function createAdminOpportunity(
  token: string,
  payload: Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt' | 'editorId'>
) {
  return postJson<{ opportunity: Opportunity }>('/api/admin/opportunities', payload, token);
}

export async function updateAdminOpportunity(
  token: string,
  id: string,
  updates: Partial<Opportunity> & { actionLabel?: string }
) {
  const res = await fetch(`/api/admin/opportunities/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });
  const data = (await res.json()) as { opportunity: Opportunity; error?: string };
  if (!res.ok) throw new Error(data.error || 'Failed to update opportunity.');
  return data;
}

export async function deleteAdminOpportunity(token: string, id: string) {
  const res = await fetch(`/api/admin/opportunities/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { deleted?: boolean; error?: string };
  if (!res.ok) throw new Error(data.error || 'Failed to delete opportunity.');
  return data;
}

export async function extractAdminSourceDraft(token: string, rawText: string) {
  return postJson<{
    title?: string;
    organisation?: string;
    category?: string;
    country?: string;
    location?: string;
    deadline?: string;
    description?: string;
    eligibility?: string[];
    qualifications?: string[];
    applicationInstructions?: string;
    editorialWarning: string;
  }>('/api/admin/ai-extract', { rawText }, token);
}
