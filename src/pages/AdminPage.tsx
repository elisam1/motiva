import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMotiva } from '../context/MotivaContext';
import {
  bootstrapAdminPasscode,
  createAdminOpportunity,
  deleteAdminOpportunity,
  extractAdminSourceDraft,
  fetchAdminAuthStatus,
  fetchAdminOpportunities,
  loginAdminDemo,
  updateAdminOpportunity,
} from '../services/dataService';
import {
  CREATIVE_DISCIPLINES,
  OPPORTUNITY_CATEGORIES,
  type EducationLevel,
  type ExperienceLevel,
  type Opportunity,
  type OpportunityCategory,
  type PublicationStatus,
  type RemoteMode,
  type VerificationStatus,
} from '../types/motiva';
import { formatReadableDate, isOpportunityExpired } from '../utils/expiry';
import { sanitizeExternalUrl } from '../utils/validation';

type AdminFilterView = 'all' | 'active' | 'pending' | 'expired' | 'archived' | 'drafts';

const EMPTY_FORM = () => {
  const today = new Date().toISOString().slice(0, 10);
  return {
    title: '',
    organisation: '',
    category: 'Internships' as OpportunityCategory,
    disciplines: ['Graphic design'] as string[],
    country: 'Ghana',
    region: 'Greater Accra',
    location: 'Accra, Ghana',
    remoteMode: 'Hybrid' as RemoteMode,
    educationLevel: 'Open / No formal degree required' as EducationLevel,
    experienceLevel: 'Entry / Emerging' as ExperienceLevel,
    skillsText: '',
    description: '',
    eligibilityText: '',
    qualificationsText: '',
    experienceRequirements: '',
    applicationInstructions: '',
    deadline: '2027-02-28',
    deadlineTimezone: 'Africa/Accra',
    sourceName: '',
    sourceUrl: '',
    applicationUrl: '',
    contactInfo: '',
    dateDiscovered: today,
    lastCheckedAt: today,
    nextReviewAt: '',
    verificationStatus: 'Pending verification' as VerificationStatus,
    publicationStatus: 'Draft' as PublicationStatus,
    editorialNotes: '',
    isDemo: false,
  };
};

export function AdminPage() {
  const {
    mode,
    firebaseUser,
    signInWithGoogle,
    signOutUser,
    adminToken,
    adminEditorId,
    setAdminSession,
    refreshOpportunities,
  } = useMotiva();

  const [authStatus, setAuthStatus] = useState<{
    mode: 'connected' | 'demo';
    requiresSetup: boolean;
    envPasscodeConfigured: boolean;
  } | null>(null);

  const [editorName, setEditorName] = useState('Accra Editorial Desk');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [adminRecords, setAdminRecords] = useState<Opportunity[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [viewFilter, setViewFilter] = useState<AdminFilterView>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [previewOpp, setPreviewOpp] = useState<Opportunity | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // AI Source Draft Assistant
  const [rawSourceText, setRawSourceText] = useState('');
  const [extracting, setExtracting] = useState(false);

  const activeToken = useMemo(() => adminToken, [adminToken]);

  useEffect(() => {
    void fetchAdminAuthStatus().then(setAuthStatus);
  }, []);

  // In Connected Mode, obtain Firebase ID token automatically when signed in
  useEffect(() => {
    if (mode === 'connected' && firebaseUser) {
      void firebaseUser.getIdToken().then((idToken) => {
        setAdminSession(idToken, firebaseUser.email || firebaseUser.uid);
      });
    }
  }, [mode, firebaseUser, setAdminSession]);

  const loadAdminRecords = useCallback(async (tokenToUse: string) => {
    setRecordsLoading(true);
    setActionError(null);
    try {
      const data = await fetchAdminOpportunities(tokenToUse);
      setAdminRecords(data.opportunities);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to load editorial records.');
    } finally {
      setRecordsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeToken) {
      void loadAdminRecords(activeToken);
    }
  }, [activeToken, loadAdminRecords]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await bootstrapAdminPasscode(passcodeInput, editorName);
      setAdminSession(res.token, res.editorId);
      setPasscodeInput('');
      setAuthStatus((prev) => (prev ? { ...prev, requiresSetup: false } : prev));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to initialize demo passcode.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await loginAdminDemo(passcodeInput, editorName);
      setAdminSession(res.token, res.editorId);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Editorial sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Overview metrics (strictly separating expired vs archived)
  const counts = useMemo(() => {
    const now = new Date();
    let active = 0;
    let pending = 0;
    let expired = 0;
    let archived = 0;
    let drafts = 0;

    for (const o of adminRecords) {
      const isExp = isOpportunityExpired(o.deadline, o.deadlineTimezone, now);
      if (o.publicationStatus === 'Archived') archived += 1;
      else if (o.publicationStatus === 'Draft') drafts += 1;
      else if (isExp) expired += 1;
      else active += 1;

      if (o.verificationStatus !== 'Verified') pending += 1;
    }

    return { active, pending, expired, archived, drafts };
  }, [adminRecords]);

  const filteredRecords = useMemo(() => {
    const now = new Date();
    return adminRecords.filter((o) => {
      const isExp = isOpportunityExpired(o.deadline, o.deadlineTimezone, now);
      if (viewFilter === 'active') return o.publicationStatus === 'Published' && !isExp;
      if (viewFilter === 'pending') return o.verificationStatus !== 'Verified';
      if (viewFilter === 'expired') return isExp;
      if (viewFilter === 'archived') return o.publicationStatus === 'Archived';
      if (viewFilter === 'drafts') return o.publicationStatus === 'Draft';
      return true;
    });
  }, [adminRecords, viewFilter]);

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM());
    setFormOpen(true);
    setActionError(null);
    setActionSuccess(null);
  };

  const startEdit = (opp: Opportunity) => {
    setEditingId(opp.id);
    setForm({
      title: opp.title,
      organisation: opp.organisation,
      category: opp.category,
      disciplines: opp.disciplines,
      country: opp.country,
      region: opp.region,
      location: opp.location,
      remoteMode: opp.remoteMode,
      educationLevel: opp.educationLevel,
      experienceLevel: opp.experienceLevel,
      skillsText: opp.skills.join(', '),
      description: opp.description,
      eligibilityText: opp.eligibility.join('\n'),
      qualificationsText: opp.qualifications.join('\n'),
      experienceRequirements: opp.experienceRequirements,
      applicationInstructions: opp.applicationInstructions,
      deadline: opp.deadline,
      deadlineTimezone: opp.deadlineTimezone || 'Africa/Accra',
      sourceName: opp.sourceName,
      sourceUrl: opp.sourceUrl,
      applicationUrl: opp.applicationUrl,
      contactInfo: opp.contactInfo || '',
      dateDiscovered: opp.dateDiscovered,
      lastCheckedAt: opp.lastCheckedAt,
      nextReviewAt: opp.nextReviewAt || '',
      verificationStatus: opp.verificationStatus,
      publicationStatus: opp.publicationStatus,
      editorialNotes: opp.editorialNotes || '',
      isDemo: opp.isDemo,
    });
    setFormOpen(true);
    setActionError(null);
    setActionSuccess(null);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken) return;
    setSaving(true);
    setActionError(null);
    setActionSuccess(null);

    const payload = {
      title: form.title.trim(),
      organisation: form.organisation.trim(),
      category: form.category,
      disciplines: form.disciplines,
      country: form.country.trim(),
      region: form.region.trim(),
      location: form.location.trim(),
      remoteMode: form.remoteMode,
      educationLevel: form.educationLevel,
      experienceLevel: form.experienceLevel,
      skills: form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description: form.description.trim(),
      eligibility: form.eligibilityText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      qualifications: form.qualificationsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      experienceRequirements: form.experienceRequirements.trim() || 'Not specified',
      applicationInstructions: form.applicationInstructions.trim() || 'Follow instructions on official source.',
      deadline: form.deadline.trim(),
      deadlineTimezone: form.deadlineTimezone.trim() || 'Africa/Accra',
      sourceName: form.sourceName.trim(),
      sourceUrl: form.sourceUrl.trim(),
      applicationUrl: form.applicationUrl.trim(),
      contactInfo: form.contactInfo.trim() || undefined,
      dateDiscovered: form.dateDiscovered,
      lastCheckedAt: form.lastCheckedAt,
      nextReviewAt: form.nextReviewAt || undefined,
      verificationStatus: form.verificationStatus,
      publicationStatus: form.publicationStatus,
      editorialNotes: form.editorialNotes.trim() || undefined,
      isDemo: form.isDemo,
    };

    try {
      if (editingId) {
        await updateAdminOpportunity(activeToken, editingId, {
          ...payload,
          actionLabel: 'Edited listing details',
        });
        setActionSuccess('Listing updated.');
      } else {
        await createAdminOpportunity(activeToken, payload);
        setActionSuccess('New opportunity record created.');
      }
      setFormOpen(false);
      await loadAdminRecords(activeToken);
      await refreshOpportunities();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save opportunity.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAction = async (
    opp: Opportunity,
    updates: Partial<Opportunity>,
    actionLabel: string
  ) => {
    if (!activeToken) return;
    setActionError(null);
    setActionSuccess(null);
    try {
      await updateAdminOpportunity(activeToken, opp.id, {
        ...updates,
        lastCheckedAt: new Date().toISOString().slice(0, 10),
        actionLabel,
      });
      setActionSuccess(`${actionLabel} completed for "${opp.title}".`);
      await loadAdminRecords(activeToken);
      await refreshOpportunities();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!activeToken) return;
    try {
      await deleteAdminOpportunity(activeToken, id);
      setDeleteConfirmId(null);
      if (selectedId === id) setSelectedId(null);
      setActionSuccess('Opportunity record deleted.');
      await loadAdminRecords(activeToken);
      await refreshOpportunities();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleAiExtract = async () => {
    if (!activeToken || rawSourceText.trim().length < 20) return;
    setExtracting(true);
    setActionError(null);
    try {
      const extracted = await extractAdminSourceDraft(activeToken, rawSourceText);
      setForm((prev) => ({
        ...prev,
        title: extracted.title || prev.title,
        organisation: extracted.organisation || prev.organisation,
        country: extracted.country || prev.country,
        location: extracted.location || prev.location,
        deadline: extracted.deadline || prev.deadline,
        description: extracted.description || prev.description,
        eligibilityText: extracted.eligibility?.join('\n') || prev.eligibilityText,
        qualificationsText: extracted.qualifications?.join('\n') || prev.qualificationsText,
        applicationInstructions: extracted.applicationInstructions || prev.applicationInstructions,
        // Never auto-mark AI-assisted draft as Verified
        verificationStatus: 'Pending verification',
        publicationStatus: 'Draft',
        editorialNotes: extracted.editorialWarning,
      }));
      setActionSuccess('AI drafted fields below. Verification remains Pending until you confirm the official source.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'AI extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const selectedRecord = adminRecords.find((o) => o.id === selectedId) || null;

  const selectForReview = (id: string) => {
    setSelectedId(id);
    const panel = document.getElementById('editorial-verification-panel');
    if (panel && window.innerWidth < 1024) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Unauthenticated Gate
  if (!activeToken) {
    return (
      <div className="max-w-[560px] mx-auto px-4 sm:px-6 py-8 sm:py-16 space-y-6">
        <div className="border border-[#141414] bg-[#F2EBDD] p-5 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#3B5A51]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                {mode === 'connected'
                  ? 'Connected Mode · Firebase Editor Authentication'
                  : 'Demo Mode · Local Demonstration Editor Login'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#141414]">MOTIVA Editorial Desk</h1>
            <p className="text-sm text-[#141414]/75 leading-relaxed">
              {mode === 'connected'
                ? 'Sign in with an authorized editor Google account configured in ADMIN_ALLOWED_EMAILS.'
                : authStatus?.requiresSetup
                ? 'Set a first-run demonstration editor passcode for this server session to test verification, publishing, archiving, and expiry workflows.'
                : 'Enter the server-configured editorial passcode to manage and verify opportunity listings.'}
            </p>
          </div>

          {authError && (
            <div className="border border-[#FF6848] bg-[#FF6848]/10 p-3 text-xs text-[#141414]">{authError}</div>
          )}

          {mode === 'connected' ? (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full min-h-[48px] py-3.5 text-sm font-bold bg-[#141414] text-[#D0FF24]"
            >
              Sign in with Google (Editorial Desk)
            </button>
          ) : (
            <form
              onSubmit={authStatus?.requiresSetup ? handleBootstrap : handleDemoLogin}
              className="space-y-4"
            >
              <label className="block space-y-1.5 text-xs font-mono">
                <span>Editor Name</span>
                <input
                  type="text"
                  value={editorName}
                  onChange={(e) => setEditorName(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-mono">
                <span>
                  {authStatus?.requiresSetup ? 'Claim First-Run Demo Passcode (min 6 chars)' : 'Editor Passcode'}
                </span>
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Enter passcode..."
                  className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                />
              </label>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] py-3 text-sm font-bold bg-[#141414] text-[#D0FF24] disabled:opacity-50"
              >
                {authLoading
                  ? 'Authenticating...'
                  : authStatus?.requiresSetup
                  ? 'Claim Demo Passcode & Enter Desk'
                  : 'Sign In to Editorial Desk'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 lg:py-14 space-y-7 sm:space-y-8">
      {/* Header */}
      <div className="border-b border-[#141414]/15 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-[#3B5A51]">
            Stage 4 · Keep It Reliable · Signed in as {adminEditorId} ({mode === 'connected' ? 'Firebase Auth' : 'Demo Session'})
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#141414]">
            MOTIVA Editorial Desk
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={startCreate}
            className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-[#141414] text-[#D0FF24]"
          >
            <Plus className="w-4 h-4" />
            <span>New Opportunity</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold border border-[#141414]/25 hover:border-[#141414]"
          >
            Lock Editorial Desk
          </button>
        </div>
      </div>

      {/* Overview Metric Strip (tabular-nums) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {[
          { key: 'all' as AdminFilterView, label: 'All Records', value: adminRecords.length },
          { key: 'active' as AdminFilterView, label: 'Published Active', value: counts.active },
          { key: 'pending' as AdminFilterView, label: 'Pending Verification', value: counts.pending },
          { key: 'expired' as AdminFilterView, label: 'Expired (Auto)', value: counts.expired },
          { key: 'archived' as AdminFilterView, label: 'Archived', value: counts.archived },
          { key: 'drafts' as AdminFilterView, label: 'Drafts', value: counts.drafts },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setViewFilter(item.key)}
            className={`min-h-[68px] p-3.5 sm:p-4 text-left border transition-colors ${
              viewFilter === item.key
                ? 'bg-[#141414] text-[#F2EBDD] border-[#141414]'
                : 'bg-[#F2EBDD] text-[#141414] border-[#141414]/20 hover:border-[#141414]'
            }`}
          >
            <p className="text-xs font-mono opacity-80 leading-snug">{item.label}</p>
            <p className="font-mono text-2xl font-bold mt-1 tabular-nums">{item.value}</p>
          </button>
        ))}
      </div>

      {actionError && (
        <div className="border border-[#FF6848] bg-[#FF6848]/10 p-4 text-sm text-[#141414]">{actionError}</div>
      )}
      {actionSuccess && (
        <div className="border border-[#3B5A51] bg-[#547B70]/10 p-4 text-sm text-[#141414]">{actionSuccess}</div>
      )}

      {/* Opportunity Create/Edit Form */}
      {formOpen && (
        <form onSubmit={handleSaveForm} className="border border-[#141414] bg-[#F2EBDD] p-4 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#141414]/15 pb-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold">
              {editingId ? 'Edit Opportunity Record' : 'Create New Opportunity Record'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-3 text-xs font-semibold underline"
            >
              Cancel
            </button>
          </div>

          {/* Optional AI Draft Extraction Helper */}
          <div className="border border-[#6548F5]/30 bg-[#6548F5]/5 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-mono text-[#5038D4] font-semibold">
                AI Source Structuring Aid (Never auto-verifies)
              </p>
            </div>
            <textarea
              rows={3}
              value={rawSourceText}
              onChange={(e) => setRawSourceText(e.target.value)}
              placeholder="Paste official announcement text to populate draft fields. You must still verify source links and deadlines manually."
              className="w-full px-3 py-2.5 text-base sm:text-xs bg-[#F2EBDD] border border-[#141414]/25"
            />
            <button
              type="button"
              disabled={extracting || rawSourceText.trim().length < 20}
              onClick={() => void handleAiExtract()}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#6548F5] text-[#F2EBDD] disabled:opacity-50"
            >
              {extracting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Extract Draft Fields</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-mono">
              <span>Title *</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Organisation *</span>
              <input
                required
                value={form.organisation}
                onChange={(e) => setForm({ ...form, organisation: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Category *</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as OpportunityCategory })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              >
                {OPPORTUNITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-mono">
              <span>Country *</span>
              <input
                required
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Region</span>
              <input
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>City / Location *</span>
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>

            <label className="space-y-1 text-xs font-mono">
              <span>Deadline (YYYY-MM-DD) *</span>
              <input
                type="date"
                required
                value={form.deadline.slice(0, 10)}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Deadline Timezone</span>
              <input
                value={form.deadlineTimezone}
                onChange={(e) => setForm({ ...form, deadlineTimezone: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Format</span>
              <select
                value={form.remoteMode}
                onChange={(e) => setForm({ ...form, remoteMode: e.target.value as RemoteMode })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              >
                <option value="In-person">In-person</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-mono">
              <span>Official Source Name *</span>
              <input
                required
                value={form.sourceName}
                onChange={(e) => setForm({ ...form, sourceName: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Official Source URL (https://...) *</span>
              <input
                type="url"
                required
                value={form.sourceUrl}
                onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Official Application URL (https://...)</span>
              <input
                type="url"
                value={form.applicationUrl}
                onChange={(e) => setForm({ ...form, applicationUrl: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>

            <label className="space-y-1 text-xs font-mono">
              <span>Date Discovered</span>
              <input
                type="date"
                value={form.dateDiscovered}
                onChange={(e) => setForm({ ...form, dateDiscovered: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Last Checked Date</span>
              <input
                type="date"
                value={form.lastCheckedAt}
                onChange={(e) => setForm({ ...form, lastCheckedAt: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Next Review Date</span>
              <input
                type="date"
                value={form.nextReviewAt}
                onChange={(e) => setForm({ ...form, nextReviewAt: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>

            <label className="space-y-1 text-xs font-mono">
              <span>Verification Status</span>
              <select
                value={form.verificationStatus}
                onChange={(e) => setForm({ ...form, verificationStatus: e.target.value as VerificationStatus })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              >
                <option value="Pending verification">Pending verification</option>
                <option value="Verified">Verified</option>
                <option value="Needs correction">Needs correction</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Publication Status</span>
              <select
                value={form.publicationStatus}
                onChange={(e) => setForm({ ...form, publicationStatus: e.target.value as PublicationStatus })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Archived">Archived</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Education Level</span>
              <select
                value={form.educationLevel}
                onChange={(e) => setForm({ ...form, educationLevel: e.target.value as EducationLevel })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              >
                <option value="Open / No formal degree required">Open / No formal degree required</option>
                <option value="Secondary / Senior High">Secondary / Senior High</option>
                <option value="Undergraduate / Tertiary">Undergraduate / Tertiary</option>
                <option value="Graduate / Postgraduate">Graduate / Postgraduate</option>
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-mono block">Creative Disciplines</span>
            <div className="flex flex-wrap gap-2">
              {CREATIVE_DISCIPLINES.map((d) => {
                const selected = form.disciplines.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        disciplines: selected
                          ? prev.disciplines.filter((x) => x !== d)
                          : [...prev.disciplines, d],
                      }))
                    }
                    className={`min-h-[44px] px-3 py-2 text-xs border ${
                      selected ? 'bg-[#141414] text-[#D0FF24] border-[#141414]' : 'border-[#141414]/25'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1 text-xs font-mono">
            <span>Description *</span>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-mono">
              <span>Eligibility Criteria (one per line)</span>
              <textarea
                rows={3}
                value={form.eligibilityText}
                onChange={(e) => setForm({ ...form, eligibilityText: e.target.value })}
                className="w-full px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Required Qualifications (one per line)</span>
              <textarea
                rows={3}
                value={form.qualificationsText}
                onChange={(e) => setForm({ ...form, qualificationsText: e.target.value })}
                className="w-full px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-mono">
              <span>Experience Requirements</span>
              <input
                value={form.experienceRequirements}
                onChange={(e) => setForm({ ...form, experienceRequirements: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Skills (comma separated)</span>
              <input
                value={form.skillsText}
                onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-mono">
              <span>Application Instructions</span>
              <textarea
                rows={2}
                value={form.applicationInstructions}
                onChange={(e) => setForm({ ...form, applicationInstructions: e.target.value })}
                className="w-full px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
            <label className="space-y-1 text-xs font-mono">
              <span>Internal Editorial Notes</span>
              <textarea
                rows={2}
                value={form.editorialNotes}
                onChange={(e) => setForm({ ...form, editorialNotes: e.target.value })}
                className="w-full px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>
          </div>

          <label className="min-h-[44px] inline-flex items-center gap-2.5 text-xs font-mono cursor-pointer">
            <input
              type="checkbox"
              checked={form.isDemo}
              onChange={(e) => setForm({ ...form, isDemo: e.target.checked })}
              className="w-4 h-4"
            />
            <span>Mark as Demonstration Record (Demo Label)</span>
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 text-sm font-bold bg-[#141414] text-[#D0FF24] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Listing'}
            </button>
          </div>
        </form>
      )}

      {/* Preview Modal */}
      {previewOpp && (
        <div className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-mono text-[#D0FF24]">Editorial Preview</span>
            <button
              type="button"
              onClick={() => setPreviewOpp(null)}
              className="min-h-[44px] px-3 text-xs underline"
            >
              Close preview
            </button>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold">{previewOpp.title}</h3>
          <p className="text-sm text-[#F2EBDD]/80">
            {previewOpp.organisation} · {previewOpp.location} · Deadline: {previewOpp.deadline} (
            {previewOpp.deadlineTimezone})
          </p>
          <p className="text-sm text-[#F2EBDD]/85">{previewOpp.description}</p>
        </div>
      )}

      {/* Listings (Mobile Card View + Desktop Table) & Verification Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 border border-[#141414]/20 bg-[#F2EBDD]">
          {recordsLoading ? (
            <div className="p-10 text-center text-sm font-mono">Loading editorial records...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#141414]/70">
              No opportunity records match the selected editorial filter.
            </div>
          ) : (
            <>
              {/* Mobile Card List (prevents cramped horizontal scrolling on 320px-430px screens) */}
              <div className="md:hidden divide-y divide-[#141414]/15">
                {filteredRecords.map((opp) => {
                  const expired = isOpportunityExpired(opp.deadline, opp.deadlineTimezone);
                  const safeSrc = sanitizeExternalUrl(opp.sourceUrl);
                  const isSelected = selectedId === opp.id;
                  return (
                    <article
                      key={opp.id}
                      className={`p-4 space-y-3 transition-colors ${isSelected ? 'bg-[#141414]/[0.06]' : ''}`}
                    >
                      <button
                        type="button"
                        onClick={() => selectForReview(opp.id)}
                        className="w-full text-left space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                          <span className="text-[#3B5A51] font-semibold">
                            {opp.verificationStatus} · {opp.publicationStatus}
                          </span>
                          <span className={expired ? 'text-[#B43318] font-semibold' : 'text-[#141414]/75'}>
                            {formatReadableDate(opp.deadline)}
                            {expired ? ' (Expired)' : ''}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-[#141414] leading-snug">{opp.title}</h3>
                        <p className="text-xs text-[#141414]/70">
                          {opp.organisation} · {opp.category}
                          {opp.isDemo ? ' · Demo' : ''}
                        </p>
                      </button>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {safeSrc && (
                          <a
                            href={safeSrc}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold border border-[#141414]/25"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Source</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setPreviewOpp(opp)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold border border-[#141414]/25"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(opp)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold border border-[#141414]/25"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {opp.verificationStatus !== 'Verified' || opp.publicationStatus !== 'Published' ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickAction(
                                opp,
                                { verificationStatus: 'Verified', publicationStatus: 'Published' },
                                'Verified & Published'
                              )
                            }
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-bold bg-[#141414] text-[#D0FF24]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verify &amp; Publish</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickAction(opp, { publicationStatus: 'Archived' }, 'Archived listing')
                            }
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold border border-[#141414]/25"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            <span>Archive</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => selectForReview(opp.id)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold border border-[#141414]/25"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>History</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(opp.id)}
                          aria-label={`Delete ${opp.title}`}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3 text-xs font-semibold border border-[#FF6848]/40 text-[#B43318] hover:bg-[#FF6848]/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#141414]/15 text-xs font-mono text-[#141414]/65">
                      <th className="p-4">Opportunity</th>
                      <th className="p-4">Deadline</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Editorial Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141414]/12">
                    {filteredRecords.map((opp) => {
                      const expired = isOpportunityExpired(opp.deadline, opp.deadlineTimezone);
                      const safeSrc = sanitizeExternalUrl(opp.sourceUrl);
                      return (
                        <tr
                          key={opp.id}
                          onClick={() => setSelectedId(opp.id)}
                          className={`cursor-pointer transition-colors ${
                            selectedId === opp.id ? 'bg-[#141414]/5' : 'hover:bg-[#141414]/[0.03]'
                          }`}
                        >
                          <td className="p-4 space-y-0.5">
                            <p className="font-semibold text-[#141414]">{opp.title}</p>
                            <p className="text-xs text-[#141414]/65">
                              {opp.organisation} · {opp.category} {opp.isDemo ? '· Demo' : ''}
                            </p>
                          </td>
                          <td className="p-4 font-mono text-xs whitespace-nowrap">
                            <span className={expired ? 'text-[#B43318] font-semibold' : ''}>
                              {formatReadableDate(opp.deadline)}
                              {expired ? ' (Expired)' : ''}
                            </span>
                          </td>
                          <td className="p-4 font-mono text-xs space-y-0.5">
                            <p className="text-[#3B5A51]">{opp.verificationStatus}</p>
                            <p className="text-[#141414]/70">{opp.publicationStatus}</p>
                          </td>
                          <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5">
                              {safeSrc && (
                                <a
                                  href={safeSrc}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Open official source to verify"
                                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[#141414]/20 hover:border-[#141414]"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                title="Preview"
                                onClick={() => setPreviewOpp(opp)}
                                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[#141414]/20 hover:border-[#141414]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Edit"
                                onClick={() => startEdit(opp)}
                                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[#141414]/20 hover:border-[#141414]"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {opp.verificationStatus !== 'Verified' || opp.publicationStatus !== 'Published' ? (
                                <button
                                  type="button"
                                  title="Verify and Publish"
                                  onClick={() =>
                                    void handleQuickAction(
                                      opp,
                                      { verificationStatus: 'Verified', publicationStatus: 'Published' },
                                      'Verified & Published'
                                    )
                                  }
                                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center bg-[#141414] text-[#D0FF24]"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  title="Archive"
                                  onClick={() =>
                                    void handleQuickAction(
                                      opp,
                                      { publicationStatus: 'Archived' },
                                      'Archived listing'
                                    )
                                  }
                                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[#141414]/20 hover:border-[#141414]"
                                >
                                  <Archive className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                title="Delete"
                                onClick={() => setDeleteConfirmId(opp.id)}
                                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[#FF6848]/40 text-[#B43318] hover:bg-[#FF6848]/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Verification Workflow & Audit History Panel */}
        <aside
          id="editorial-verification-panel"
          className="lg:col-span-4 border border-[#141414]/20 p-5 sm:p-6 bg-[#F2EBDD] space-y-5 h-fit"
        >
          {deleteConfirmId && (
            <div className="border border-[#FF6848] bg-[#FF6848]/10 p-4 space-y-3">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#B43318]" />
                <span>Confirm permanent deletion?</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleDelete(deleteConfirmId)}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold bg-[#FF6848] text-[#141414]"
                >
                  Delete Record
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmId(null)}
                  className="min-h-[44px] px-4 py-2 text-xs border border-[#141414]/25"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {selectedRecord ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono text-[#3B5A51]">
                <ShieldCheck className="w-4 h-4" />
                <span>Verification Workflow &amp; History</span>
              </div>
              <h3 className="font-display text-xl font-bold">{selectedRecord.title}</h3>
              <p className="text-xs text-[#141414]/70">
                Last checked: {formatReadableDate(selectedRecord.lastCheckedAt)} · Timezone:{' '}
                {selectedRecord.deadlineTimezone}
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleQuickAction(
                      selectedRecord,
                      { verificationStatus: 'Verified', publicationStatus: 'Published' },
                      'Verified & Published'
                    )
                  }
                  className="min-h-[44px] px-3.5 py-2 text-xs font-bold bg-[#141414] text-[#D0FF24]"
                >
                  Verify &amp; Publish
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleQuickAction(
                      selectedRecord,
                      { verificationStatus: 'Needs correction', publicationStatus: 'Draft' },
                      'Flagged Needs Correction'
                    )
                  }
                  className="min-h-[44px] px-3.5 py-2 text-xs font-semibold border border-[#141414]/25"
                >
                  Needs Correction
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleQuickAction(
                      selectedRecord,
                      { publicationStatus: 'Archived' },
                      'Archived listing'
                    )
                  }
                  className="min-h-[44px] px-3.5 py-2 text-xs font-semibold border border-[#141414]/25"
                >
                  Archive
                </button>
              </div>

              <div className="pt-3 border-t border-[#141414]/15 space-y-2.5">
                <p className="text-xs font-mono text-[#141414]/65 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Verification History</span>
                </p>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {(selectedRecord.verificationHistory || []).map((entry) => (
                    <div key={entry.id} className="border border-[#141414]/12 p-3 text-xs space-y-1">
                      <p className="font-semibold">{entry.action}</p>
                      <p className="font-mono text-[#141414]/60">
                        {new Date(entry.timestamp).toLocaleString()} · {entry.editorId}
                      </p>
                      {entry.notes && <p className="text-[#141414]/80">{entry.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2 text-sm text-[#141414]/70">
              <p className="font-display font-bold text-base text-[#141414]">Editorial Verification Checklist</p>
              <p>Select any listing to review its verification history, flag corrections, verify, or archive.</p>
              <ol className="list-decimal pl-4 space-y-1 text-xs pt-2">
                <li>Open the official source URL.</li>
                <li>Confirm eligibility, instructions, and deadline.</li>
                <li>Record last checked date and editorial notes.</li>
                <li>Mark Verified and Publish.</li>
              </ol>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
