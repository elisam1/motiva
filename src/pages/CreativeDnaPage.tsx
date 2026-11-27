import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Edit3, Loader2, Save, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useMotiva } from '../context/MotivaContext';
import { requestCreativeDnaSummary } from '../services/dataService';
import {
  CREATIVE_APPROACHES,
  CREATIVE_DISCIPLINES,
  JOURNEY_STAGES,
  LOOKING_FOR_OPTIONS,
  PARTICIPATION_SCOPES,
  type CreativeUserProfile,
} from '../types/motiva';

const DNA_DRAFT_KEY = 'motiva_dna_draft_v1';

interface DnaDraft {
  step: number;
  disciplines: string[];
  approaches: string[];
  lookingFor: string[];
  experienceStage: string;
  participationLocations: string[];
  displayName: string;
  country: string;
  region: string;
  experienceDescription: string;
  skillsText: string;
  interestsText: string;
  goalsText: string;
}

function readDraft(): Partial<DnaDraft> | null {
  try {
    const raw = window.localStorage.getItem(DNA_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Partial<DnaDraft>) : null;
  } catch {
    return null;
  }
}

export function CreativeDnaPage() {
  const navigate = useNavigate();
  const { profile, saveProfile, mode } = useMotiva();

  const savedDraft = !profile ? readDraft() : null;

  const [editing, setEditing] = useState<boolean>(!profile);
  const [step, setStep] = useState<number>(savedDraft?.step || 1);

  const [disciplines, setDisciplines] = useState<string[]>(
    profile?.creativeDNA.disciplines || savedDraft?.disciplines || []
  );
  const [approaches, setApproaches] = useState<string[]>(
    profile?.creativeDNA.approaches || savedDraft?.approaches || []
  );
  const [lookingFor, setLookingFor] = useState<string[]>(
    profile?.creativeDNA.lookingFor || savedDraft?.lookingFor || []
  );
  const [experienceStage, setExperienceStage] = useState<string>(
    profile?.experienceStage || savedDraft?.experienceStage || ''
  );
  const [participationLocations, setParticipationLocations] = useState<string[]>(
    profile?.creativeDNA.participationLocations || savedDraft?.participationLocations || []
  );

  // Optional contextual fields
  const [displayName, setDisplayName] = useState<string>(
    profile?.displayName || savedDraft?.displayName || ''
  );
  const [country, setCountry] = useState<string>(profile?.country || savedDraft?.country || 'Ghana');
  const [region, setRegion] = useState<string>(profile?.region || savedDraft?.region || '');
  const [experienceDescription, setExperienceDescription] = useState<string>(
    profile?.experienceDescription || savedDraft?.experienceDescription || ''
  );
  const [skillsText, setSkillsText] = useState<string>(
    (profile?.skills || []).join(', ') || savedDraft?.skillsText || ''
  );
  const [interestsText, setInterestsText] = useState<string>(
    (profile?.interests || []).join(', ') || savedDraft?.interestsText || ''
  );
  const [goalsText, setGoalsText] = useState<string>(
    (profile?.goals || []).join(', ') || savedDraft?.goalsText || ''
  );

  // Editable summary fields
  const [headline, setHeadline] = useState<string>(profile?.creativeDNA.headline || '');
  const [summary, setSummary] = useState<string>(profile?.creativeDNA.summary || '');
  const [developmentDirections, setDevelopmentDirections] = useState<string[]>(
    profile?.creativeDNA.developmentDirections || []
  );

  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editSummaryMode, setEditSummaryMode] = useState(false);
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);

  // Auto-save onboarding progress so users can resume seamlessly
  useEffect(() => {
    if (!editing) return;
    try {
      const draft: DnaDraft = {
        step,
        disciplines,
        approaches,
        lookingFor,
        experienceStage,
        participationLocations,
        displayName,
        country,
        region,
        experienceDescription,
        skillsText,
        interestsText,
        goalsText,
      };
      window.localStorage.setItem(DNA_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage error
    }
  }, [
    editing,
    step,
    disciplines,
    approaches,
    lookingFor,
    experienceStage,
    participationLocations,
    displayName,
    country,
    region,
    experienceDescription,
    skillsText,
    interestsText,
    goalsText,
  ]);

  const toggleItem = (list: string[], setter: (v: string[]) => void, item: string) => {
    setter(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const splitCommaList = (val: string) =>
    val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSaveProgressAndExit = () => {
    setDraftSavedNotice(true);
    setTimeout(() => {
      navigate('/discover');
    }, 350);
  };

  const handleCompleteDna = async () => {
    setGenerating(true);
    setErrorMsg(null);
    const skills = splitCommaList(skillsText);
    const interests = splitCommaList(interestsText);
    const goals = splitCommaList(goalsText);

    try {
      const synthesized = await requestCreativeDnaSummary({
        displayName: displayName.trim() || undefined,
        disciplines,
        approaches,
        lookingFor,
        experienceStage: experienceStage || 'Exploring',
        participationLocations,
        experienceDescription: experienceDescription.trim() || undefined,
        skills,
        interests,
        goals,
      });

      const now = new Date().toISOString();
      const nextProfile: CreativeUserProfile = {
        id: profile?.id || `creator-${Date.now()}`,
        displayName: displayName.trim(),
        country: country.trim() || 'Ghana',
        region: region.trim(),
        experienceDescription: experienceDescription.trim(),
        skills,
        interests,
        goals,
        experienceStage: experienceStage || 'Exploring',
        locations: participationLocations,
        creativeDNA: {
          headline: synthesized.headline,
          summary: synthesized.summary,
          disciplines,
          approaches,
          lookingFor,
          experienceStage: experienceStage || 'Exploring',
          participationLocations,
          developmentDirections: synthesized.developmentDirections,
        },
        createdAt: profile?.createdAt || now,
        updatedAt: now,
      };

      setHeadline(synthesized.headline);
      setSummary(synthesized.summary);
      setDevelopmentDirections(synthesized.developmentDirections);
      await saveProfile(nextProfile);
      window.localStorage.removeItem(DNA_DRAFT_KEY);
      setEditing(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate AI summary.';
      setErrorMsg(msg);
      const fallbackHeadline = `${disciplines[0] || 'Creative'} ${approaches[0] || 'Practitioner'}`;
      const fallbackSummary = `Working at the ${experienceStage || 'Exploring'} stage across ${
        disciplines.join(', ') || 'creative practice'
      }, focused on ${lookingFor.join(', ') || 'new opportunities'}.`;
      const fallbackDirs = [
        'Explore verified opportunities matching your core disciplines.',
        'Use Playground prompts to build fresh, self-directed portfolio artefacts.',
        'Check eligibility requirements carefully before opening official applications.',
      ];

      const now = new Date().toISOString();
      const nextProfile: CreativeUserProfile = {
        id: profile?.id || `creator-${Date.now()}`,
        displayName: displayName.trim(),
        country: country.trim() || 'Ghana',
        region: region.trim(),
        experienceDescription: experienceDescription.trim(),
        skills,
        interests,
        goals,
        experienceStage: experienceStage || 'Exploring',
        locations: participationLocations,
        creativeDNA: {
          headline: fallbackHeadline,
          summary: fallbackSummary,
          disciplines,
          approaches,
          lookingFor,
          experienceStage: experienceStage || 'Exploring',
          participationLocations,
          developmentDirections: fallbackDirs,
        },
        createdAt: profile?.createdAt || now,
        updatedAt: now,
      };
      setHeadline(fallbackHeadline);
      setSummary(fallbackSummary);
      setDevelopmentDirections(fallbackDirs);
      await saveProfile(nextProfile);
      window.localStorage.removeItem(DNA_DRAFT_KEY);
      setEditing(false);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEditedSummary = async () => {
    if (!profile) return;
    const updated: CreativeUserProfile = {
      ...profile,
      creativeDNA: {
        ...profile.creativeDNA,
        headline: headline.trim() || profile.creativeDNA.headline,
        summary: summary.trim() || profile.creativeDNA.summary,
        developmentDirections,
      },
      updatedAt: new Date().toISOString(),
    };
    await saveProfile(updated);
    setEditSummaryMode(false);
  };

  if (!editing && profile) {
    return (
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#141414]/15 pb-5">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#3B5A51]">
              Creative DNA Profile · {mode === 'connected' ? 'Synced to your account' : 'Saved on this browser'}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#141414]">
              {profile.displayName ? `${profile.displayName} — Creative DNA` : 'Your Creative DNA'}
            </h1>
          </div>

          <div className="grid grid-cols-2 sm:flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setEditing(true);
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold border border-[#141414] text-[#141414] hover:bg-[#141414]/5"
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0" />
              <span>Edit Answers</span>
            </button>
            <Link
              to="/intelligence"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-[#141414] text-[#D0FF24]"
            >
              <span>Match Opportunities</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </div>

        {errorMsg && (
          <div className="border border-[#FF6848] bg-[#FF6848]/10 p-4 text-xs text-[#141414]">
            AI summary note: {errorMsg} Your Creative DNA selections were still saved and can be edited below.
          </div>
        )}

        {/* Generated Identity Card */}
        <section className="bg-[#141414] text-[#F2EBDD] p-6 sm:p-8 lg:p-12 border border-[#141414] space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono text-[#D0FF24]">Creative Identity Headline</p>
              {editSummaryMode ? (
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-xl sm:text-2xl font-display font-bold bg-[#222] border border-[#F2EBDD]/30 text-[#F2EBDD]"
                />
              ) : (
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
                  {profile.creativeDNA.headline}
                </h2>
              )}
            </div>

            <button
              type="button"
              onClick={() => (editSummaryMode ? void handleSaveEditedSummary() : setEditSummaryMode(true))}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold border border-[#F2EBDD]/30 hover:border-[#D0FF24] text-[#F2EBDD] self-start"
            >
              {editSummaryMode ? 'Save Summary Edits' : 'Edit Summary Text'}
            </button>
          </div>

          {editSummaryMode ? (
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 text-base sm:text-sm bg-[#222] border border-[#F2EBDD]/30 text-[#F2EBDD]"
            />
          ) : (
            <p className="text-base sm:text-lg text-[#F2EBDD]/85 leading-relaxed max-w-3xl">
              {profile.creativeDNA.summary}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-5 border-t border-[#F2EBDD]/15 text-sm">
            <div>
              <p className="text-xs font-mono text-[#C7A56B] mb-1">Selected Disciplines</p>
              <p className="text-[#F2EBDD]/90">{profile.creativeDNA.disciplines.join(' · ') || 'None specified'}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#C7A56B] mb-1">Creative Approach</p>
              <p className="text-[#F2EBDD]/90">{profile.creativeDNA.approaches.join(' · ') || 'None specified'}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#C7A56B] mb-1">Experience Stage</p>
              <p className="text-[#F2EBDD]/90">{profile.experienceStage || 'Exploring'}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#C7A56B] mb-1">Participation Scope</p>
              <p className="text-[#F2EBDD]/90">
                {profile.creativeDNA.participationLocations.join(' · ') || profile.country}
              </p>
            </div>
          </div>
        </section>

        {/* Detailed Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <div className="border border-[#141414]/20 p-5 sm:p-7 space-y-4">
            <h3 className="font-display text-xl font-bold">Profile Details</h3>
            <dl className="divide-y divide-[#141414]/12 text-sm">
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70">Location</dt>
                <dd className="font-medium">
                  {[profile.region, profile.country].filter(Boolean).join(', ') || 'Not specified'}
                </dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70">Looking For</dt>
                <dd className="sm:text-right">{profile.creativeDNA.lookingFor.join(', ') || 'Not specified'}</dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70">Skills</dt>
                <dd className="sm:text-right">{profile.skills.join(', ') || 'Not specified'}</dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70">Interests</dt>
                <dd className="sm:text-right">{profile.interests.join(', ') || 'Not specified'}</dd>
              </div>
              <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70">Goals</dt>
                <dd className="sm:text-right">{profile.goals.join(', ') || 'Not specified'}</dd>
              </div>
            </dl>
          </div>

          <div className="border border-[#141414]/20 p-5 sm:p-7 space-y-4">
            <h3 className="font-display text-xl font-bold">Suggested Development Directions</h3>
            <ul className="space-y-3 text-sm text-[#141414]/85">
              {profile.creativeDNA.developmentDirections.map((dir, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-mono text-xs font-bold text-[#5038D4] pt-0.5">0{i + 1}</span>
                  <span>{dir}</span>
                </li>
              ))}
            </ul>
            <div className="pt-4 flex flex-col sm:flex-row gap-3">
              <Link
                to="/growth-map"
                className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold bg-[#6548F5] text-[#F2EBDD]"
              >
                Open Growth Pathway
              </Link>
              <Link
                to="/my-space"
                className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold border border-[#141414]"
              >
                Go to My Space
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14 space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#141414]/15 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-mono text-[#5038D4]">Creative DNA · Stage {step} of 6</p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#141414]">
            Discover Your Creative DNA
          </h1>
        </div>
        <button
          type="button"
          onClick={handleSaveProgressAndExit}
          className="min-h-[44px] inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold border border-[#141414]/25 text-[#141414] hover:border-[#141414] self-start sm:self-auto"
        >
          <Save className="w-3.5 h-3.5 shrink-0" />
          <span>{draftSavedNotice ? 'Progress saved' : 'Save progress & browse'}</span>
        </button>
      </div>

      {/* Interactive Progress Indicator */}
      <div className="grid grid-cols-6 gap-2" aria-label="Progress">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setStep(n)}
            className="min-h-[28px] flex items-center"
            aria-label={`Jump to stage ${n}`}
          >
            <span className={`block w-full h-2 transition-colors ${n <= step ? 'bg-[#141414]' : 'bg-[#141414]/15'}`} />
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16 }}
          className="border border-[#141414]/20 p-4 sm:p-8 lg:p-10 bg-[#F2EBDD] space-y-6"
        >
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono text-[#3B5A51]">Stage 1 · Select all that apply</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">What do you create?</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CREATIVE_DISCIPLINES.map((item) => {
                  const selected = disciplines.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(disciplines, setDisciplines, item)}
                      className={`min-h-[52px] p-4 text-left text-sm sm:text-base font-medium border flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                          : 'border-[#141414]/25 text-[#141414] hover:border-[#141414]'
                      }`}
                    >
                      <span>{item}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono text-[#3B5A51]">Stage 2 · Select all that resonate</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  What describes your approach?
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CREATIVE_APPROACHES.map((item) => {
                  const selected = approaches.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(approaches, setApproaches, item)}
                      className={`min-h-[52px] p-4 text-left text-sm sm:text-base font-medium border flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                          : 'border-[#141414]/25 text-[#141414] hover:border-[#141414]'
                      }`}
                    >
                      <span>{item}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono text-[#3B5A51]">Stage 3 · Select your current priorities</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">What are you looking for?</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {LOOKING_FOR_OPTIONS.map((item) => {
                  const selected = lookingFor.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(lookingFor, setLookingFor, item)}
                      className={`min-h-[52px] p-4 text-left text-sm sm:text-base font-medium border flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                          : 'border-[#141414]/25 text-[#141414] hover:border-[#141414]'
                      }`}
                    >
                      <span>{item}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono text-[#3B5A51]">Stage 4 · Choose one stage</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  Where are you in your journey?
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {JOURNEY_STAGES.map((item) => {
                  const selected = experienceStage === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setExperienceStage(item)}
                      className={`min-h-[52px] p-4 text-left text-sm sm:text-base font-medium border flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                          : 'border-[#141414]/25 text-[#141414] hover:border-[#141414]'
                      }`}
                    >
                      <span>{item}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono text-[#3B5A51]">Stage 5 · Geographic &amp; format reach</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  Where can you participate?
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PARTICIPATION_SCOPES.map((item) => {
                  const selected = participationLocations.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(participationLocations, setParticipationLocations, item)}
                      className={`min-h-[52px] p-4 text-left text-sm sm:text-base font-medium border flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                          : 'border-[#141414]/25 text-[#141414] hover:border-[#141414]'
                      }`}
                    >
                      <span>{item}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-mono text-[#3B5A51]">
                  Stage 6 · Optional context (never collects IDs or documents)
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  Location &amp; Experience Details
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1.5 text-xs font-mono">
                  <span>Preferred Display Name</span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Kwame A."
                    className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-mono">
                  <span>Country</span>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Ghana"
                    className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-mono">
                  <span>Region / City</span>
                  <input
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Greater Accra"
                    className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-mono">
                <span>Skills (comma separated)</span>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="e.g. Figma, Documentary editing, DaVinci Resolve"
                  className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs font-mono">
                  <span>Interests (comma separated)</span>
                  <input
                    type="text"
                    value={interestsText}
                    onChange={(e) => setInterestsText(e.target.value)}
                    placeholder="e.g. Urban architecture, Youth music culture"
                    className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-mono">
                  <span>Goals (comma separated)</span>
                  <input
                    type="text"
                    value={goalsText}
                    onChange={(e) => setGoalsText(e.target.value)}
                    placeholder="e.g. Launch short film, Studio internship"
                    className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-mono">
                <span>Brief Experience Description</span>
                <textarea
                  rows={3}
                  value={experienceDescription}
                  onChange={(e) => setExperienceDescription(e.target.value)}
                  placeholder="Share real projects or workshops you have completed so MOTIVA Intelligence stays grounded in truth."
                  className="w-full px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                />
              </label>
            </div>
          )}

          {/* Thumb-Friendly Back & Continue Navigation Controls */}
          <div className="pt-5 border-t border-[#141414]/15 grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-3">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold border border-[#141414]/25 disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back</span>
            </button>

            {step < 6 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(6, s + 1))}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-bold bg-[#141414] text-[#D0FF24]"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                disabled={generating}
                onClick={() => void handleCompleteDna()}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-[#141414] text-[#D0FF24] disabled:opacity-60"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Sparkles className="w-4 h-4 shrink-0" />}
                <span>{generating ? 'Saving...' : 'Complete DNA'}</span>
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
