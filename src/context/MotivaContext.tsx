import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  fetchActiveOpportunities,
  fetchOpportunityById,
  getDataMode,
  loadUserState,
  saveUserState,
  type PersistedUserState,
} from '../services/dataService';
import { getFirebaseRuntime } from '../services/firebaseClient';
import type { CreativeUserProfile, DataMode, Opportunity } from '../types/motiva';

interface MotivaContextValue {
  mode: DataMode;
  firebaseUser: User | null;
  authReady: boolean;
  opportunities: Opportunity[];
  opportunitiesLoading: boolean;
  lastExpiryCheckAt: string;
  profile: CreativeUserProfile | null;
  savedIds: string[];
  savedOpportunities: Opportunity[];
  recentlyViewedIds: string[];
  activeChallengeIds: string[];
  challengeChecklists: Record<string, string[]>;
  eligibilityChecklistState: Record<string, Record<number, 'met' | 'confirm' | 'unmet'>>;
  growthChecklistState: Record<string, boolean>;
  adminToken: string | null;
  adminEditorId: string | null;
  setAdminSession: (token: string | null, editorId: string | null) => void;
  refreshOpportunities: () => Promise<void>;
  saveProfile: (profile: CreativeUserProfile | null) => Promise<void>;
  toggleBookmark: (opportunityId: string) => Promise<void>;
  recordViewedOpportunity: (opportunityId: string) => void;
  toggleActiveChallenge: (challengeId: string) => Promise<void>;
  toggleChallengeChecklistItem: (challengeId: string, step: string) => Promise<void>;
  setEligibilityStepStatus: (
    opportunityId: string,
    index: number,
    status: 'met' | 'confirm' | 'unmet'
  ) => Promise<void>;
  toggleGrowthChecklistItem: (key: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const MotivaContext = createContext<MotivaContextValue | null>(null);

export function MotivaProvider({ children }: { children: React.ReactNode }) {
  const mode = getDataMode();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [savedLookup, setSavedLookup] = useState<Record<string, Opportunity>>({});
  const [opportunitiesLoading, setOpportunitiesLoading] = useState(true);
  const [lastExpiryCheckAt, setLastExpiryCheckAt] = useState<string>(new Date().toISOString());

  const [userState, setUserState] = useState<PersistedUserState>({
    profile: null,
    savedIds: [],
    recentlyViewedIds: [],
    activeChallengeIds: [],
    challengeChecklists: {},
    eligibilityChecklistState: {},
    growthChecklistState: {},
  });
  const userStateRef = useRef<PersistedUserState>(userState);

  // Admin session token held strictly in memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEditorId, setAdminEditorId] = useState<string | null>(null);

  const setAdminSession = useCallback((token: string | null, editorId: string | null) => {
    setAdminToken(token);
    setAdminEditorId(editorId);
  }, []);

  const refreshOpportunities = useCallback(async () => {
    setOpportunitiesLoading(true);
    try {
      const { opportunities: active, checkedAt } = await fetchActiveOpportunities();
      setOpportunities(active);
      setLastExpiryCheckAt(checkedAt);
    } finally {
      setOpportunitiesLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshOpportunities();
  }, [refreshOpportunities]);

  useEffect(() => {
    const runtime = getFirebaseRuntime();
    if (!runtime.configured || !runtime.auth) {
      setAuthReady(true);
      void loadUserState().then((loaded) => {
        userStateRef.current = loaded;
        setUserState(loaded);
      });
      return;
    }

    const unsub = onAuthStateChanged(runtime.auth, async (user) => {
      setFirebaseUser(user);
      const loaded = await loadUserState(user?.uid);
      userStateRef.current = loaded;
      setUserState(loaded);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Resolve any saved IDs (including expired items) so saved lists can explicitly display expired indicators
  useEffect(() => {
    let cancelled = false;
    async function hydrateSaved() {
      const next: Record<string, Opportunity> = {};
      for (const opp of opportunities) {
        next[opp.id] = opp;
      }
      for (const savedId of userState.savedIds) {
        if (!next[savedId]) {
          const fetched = await fetchOpportunityById(savedId);
          if (fetched) next[savedId] = fetched;
        }
      }
      if (!cancelled) {
        setSavedLookup(next);
      }
    }
    void hydrateSaved();
    return () => {
      cancelled = true;
    };
  }, [opportunities, userState.savedIds]);

  const persist = useCallback(
    async (updater: (prev: PersistedUserState) => PersistedUserState) => {
      const nextState = updater(userStateRef.current);
      userStateRef.current = nextState;
      setUserState(nextState);
      await saveUserState(nextState, firebaseUser?.uid);
    },
    [firebaseUser?.uid]
  );

  const saveProfile = useCallback(
    async (profile: CreativeUserProfile | null) => {
      await persist((prev) => ({ ...prev, profile }));
    },
    [persist]
  );

  const toggleBookmark = useCallback(
    async (opportunityId: string) => {
      await persist((prev) => {
        const exists = prev.savedIds.includes(opportunityId);
        return {
          ...prev,
          savedIds: exists
            ? prev.savedIds.filter((id) => id !== opportunityId)
            : [opportunityId, ...prev.savedIds],
        };
      });
    },
    [persist]
  );

  const recordViewedOpportunity = useCallback(
    (opportunityId: string) => {
      void persist((prev) => {
        const filtered = prev.recentlyViewedIds.filter((id) => id !== opportunityId);
        return {
          ...prev,
          recentlyViewedIds: [opportunityId, ...filtered].slice(0, 8),
        };
      });
    },
    [persist]
  );

  const toggleActiveChallenge = useCallback(
    async (challengeId: string) => {
      await persist((prev) => {
        const exists = prev.activeChallengeIds.includes(challengeId);
        return {
          ...prev,
          activeChallengeIds: exists
            ? prev.activeChallengeIds.filter((id) => id !== challengeId)
            : [challengeId, ...prev.activeChallengeIds],
        };
      });
    },
    [persist]
  );

  const toggleChallengeChecklistItem = useCallback(
    async (challengeId: string, step: string) => {
      await persist((prev) => {
        const current = prev.challengeChecklists[challengeId] || [];
        const exists = current.includes(step);
        return {
          ...prev,
          challengeChecklists: {
            ...prev.challengeChecklists,
            [challengeId]: exists ? current.filter((s) => s !== step) : [...current, step],
          },
        };
      });
    },
    [persist]
  );

  const setEligibilityStepStatus = useCallback(
    async (opportunityId: string, index: number, status: 'met' | 'confirm' | 'unmet') => {
      await persist((prev) => ({
        ...prev,
        eligibilityChecklistState: {
          ...prev.eligibilityChecklistState,
          [opportunityId]: {
            ...(prev.eligibilityChecklistState[opportunityId] || {}),
            [index]: status,
          },
        },
      }));
    },
    [persist]
  );

  const toggleGrowthChecklistItem = useCallback(
    async (key: string) => {
      await persist((prev) => ({
        ...prev,
        growthChecklistState: {
          ...prev.growthChecklistState,
          [key]: !prev.growthChecklistState[key],
        },
      }));
    },
    [persist]
  );

  const signInWithGoogle = useCallback(async () => {
    const runtime = getFirebaseRuntime();
    if (!runtime.configured || !runtime.auth || !runtime.googleProvider) return;
    await signInWithPopup(runtime.auth, runtime.googleProvider);
  }, []);

  const signOutUser = useCallback(async () => {
    const runtime = getFirebaseRuntime();
    if (runtime.configured && runtime.auth) {
      await signOut(runtime.auth);
    }
    setAdminSession(null, null);
  }, [setAdminSession]);

  const savedOpportunities = userState.savedIds
    .map((id) => savedLookup[id])
    .filter((o): o is Opportunity => Boolean(o));

  return (
    <MotivaContext.Provider
      value={{
        mode,
        firebaseUser,
        authReady,
        opportunities,
        opportunitiesLoading,
        lastExpiryCheckAt,
        profile: userState.profile,
        savedIds: userState.savedIds,
        savedOpportunities,
        recentlyViewedIds: userState.recentlyViewedIds,
        activeChallengeIds: userState.activeChallengeIds,
        challengeChecklists: userState.challengeChecklists,
        eligibilityChecklistState: userState.eligibilityChecklistState,
        growthChecklistState: userState.growthChecklistState,
        adminToken,
        adminEditorId,
        setAdminSession,
        refreshOpportunities,
        saveProfile,
        toggleBookmark,
        recordViewedOpportunity,
        toggleActiveChallenge,
        toggleChallengeChecklistItem,
        setEligibilityStepStatus,
        toggleGrowthChecklistItem,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </MotivaContext.Provider>
  );
}

export function useMotiva() {
  const ctx = useContext(MotivaContext);
  if (!ctx) throw new Error('useMotiva must be used inside MotivaProvider');
  return ctx;
}
