import React, { useState } from 'react';
import { CheckSquare, ExternalLink, Loader2, Sparkles, Square } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useMotiva } from '../context/MotivaContext';
import { SEED_CHALLENGES } from '../data/seedData';
import { requestPlaygroundBrainstorm } from '../services/dataService';
import type { Challenge } from '../types/motiva';
import { sanitizeExternalUrl } from '../utils/validation';

export function PlaygroundPage() {
  const {
    activeChallengeIds,
    toggleActiveChallenge,
    challengeChecklists,
    toggleChallengeChecklistItem,
  } = useMotiva();

  const [selectedChallenge, setSelectedChallenge] = useState<Challenge>(
    SEED_CHALLENGES.find((c) => c.type === 'MOTIVA_PROMPT') || SEED_CHALLENGES[0]
  );
  const [userAngle, setUserAngle] = useState('');
  const [brainstorming, setBrainstorming] = useState(false);
  const [brainstormError, setBrainstormError] = useState<string | null>(null);
  const [brainstormResult, setBrainstormResult] = useState<{
    conceptSeed: string;
    visualOrSonicDirection: string;
    executionPlan: string[];
    constraintTip: string;
  } | null>(null);

  const officialCalls = SEED_CHALLENGES.filter((c) => c.type === 'OFFICIAL_OPPORTUNITY');
  const motivaPrompts = SEED_CHALLENGES.filter((c) => c.type === 'MOTIVA_PROMPT');

  const handleSelectChallenge = (challenge: Challenge) => {
    setSelectedChallenge(challenge);
    setBrainstormResult(null);
    setBrainstormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrainstorm = async () => {
    setBrainstorming(true);
    setBrainstormError(null);
    try {
      const res = await requestPlaygroundBrainstorm(selectedChallenge, userAngle.trim() || undefined);
      setBrainstormResult(res);
    } catch (err) {
      setBrainstormError(err instanceof Error ? err.message : 'Unable to brainstorm right now.');
    } finally {
      setBrainstorming(false);
    }
  };

  const completedSteps = challengeChecklists[selectedChallenge.id] || [];
  const isActive = activeChallengeIds.includes(selectedChallenge.id);
  const safeSourceUrl = sanitizeExternalUrl(selectedChallenge.sourceUrl);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14 space-y-10 sm:space-y-14">
      {/* Header */}
      <div className="border-b border-[#141414]/15 pb-6 space-y-2">
        <p className="text-xs font-mono text-[#B43318]">
          The Playground · Practice Prompts &amp; Creative Open Calls
        </p>
        <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#141414]">
          Build Through Action
        </h1>
        <p className="text-sm sm:text-base text-[#141414]/80 max-w-2xl">
          MOTIVA keeps platform-created practice prompts clearly separated from official third-party competitions and
          festivals so creators always know what is an open practice studio vs an external submission call.
        </p>
      </div>

      {/* Interactive Studio Workspace for Selected Item */}
      <section className="border border-[#141414] bg-[#141414] text-[#F2EBDD] grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto relative overflow-hidden border-b lg:border-b-0 lg:border-r border-[#F2EBDD]/15">
          <SafeImage
            src={selectedChallenge.artworkUrl}
            alt={selectedChallenge.title}
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`text-xs font-mono font-semibold ${
                selectedChallenge.type === 'MOTIVA_PROMPT' ? 'text-[#D0FF24]' : 'text-[#C7A56B]'
              }`}
            >
              {selectedChallenge.type === 'MOTIVA_PROMPT'
                ? 'MOTIVA Practice Prompt · Platform-Created'
                : `Official Opportunity · ${selectedChallenge.organiser}`}
            </span>
            <span className="text-xs font-mono text-[#F2EBDD]/75">{selectedChallenge.duration}</span>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">{selectedChallenge.title}</h2>
            <p className="text-xs font-mono text-[#F2EBDD]/75">
              Discipline: {selectedChallenge.discipline} · Tools: {selectedChallenge.suggestedTools.join(', ')}
            </p>
            <p className="text-sm sm:text-base text-[#F2EBDD]/90 leading-relaxed pt-1">
              {selectedChallenge.creativeBrief}
            </p>
          </div>

          {/* Checklist */}
          <div className="space-y-3 pt-3 border-t border-[#F2EBDD]/15">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-mono text-[#C7A56B]">Project Planning Checklist</p>
              <button
                type="button"
                onClick={() => void toggleActiveChallenge(selectedChallenge.id)}
                className={`min-h-[44px] px-4 py-2 text-xs font-semibold border transition-colors ${
                  isActive
                    ? 'bg-[#D0FF24] text-[#141414] border-[#D0FF24]'
                    : 'border-[#F2EBDD]/30 text-[#F2EBDD] hover:border-[#F2EBDD]'
                }`}
              >
                {isActive ? 'Tracked in My Space' : 'Track in My Space'}
              </button>
            </div>
            <div className="space-y-1.5">
              {selectedChallenge.checklist.map((step) => {
                const done = completedSteps.includes(step);
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() => void toggleChallengeChecklistItem(selectedChallenge.id, step)}
                    className="w-full min-h-[44px] py-2 text-left flex items-start gap-3 text-sm text-[#F2EBDD]/90 hover:text-[#D0FF24]"
                  >
                    {done ? (
                      <CheckSquare className="w-5 h-5 text-[#D0FF24] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-[#F2EBDD]/50 shrink-0 mt-0.5" />
                    )}
                    <span className={done ? 'line-through text-[#F2EBDD]/55' : ''}>{step}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* AI Brainstorming Action */}
          <div className="pt-4 border-t border-[#F2EBDD]/15 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={userAngle}
                onChange={(e) => setUserAngle(e.target.value)}
                placeholder="Optional angle (e.g. Makola market morning, Takoradi harbour)..."
                className="flex-1 min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#222] border border-[#F2EBDD]/25 text-[#F2EBDD] focus:border-[#D0FF24] focus:outline-none"
              />
              <button
                type="button"
                disabled={brainstorming}
                onClick={() => void handleBrainstorm()}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold bg-[#D0FF24] text-[#141414] disabled:opacity-60 whitespace-nowrap"
              >
                {brainstorming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 shrink-0" />}
                <span>{brainstorming ? 'Brainstorming...' : 'AI Brainstorm'}</span>
              </button>
            </div>

            {safeSourceUrl && (
              <a
                href={safeSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-mono text-[#D0FF24] underline underline-offset-4"
              >
                <span>Open official organiser source ({selectedChallenge.organiser})</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}

            {brainstormError && <p className="text-xs text-[#FF6848]">{brainstormError}</p>}

            {brainstormResult && (
              <div className="border border-[#D0FF24]/40 bg-[#1D1D1D] p-4 sm:p-5 space-y-3 text-sm">
                <p className="text-xs font-mono text-[#D0FF24]">AI Creative Concept Seed</p>
                <p className="font-medium text-[#F2EBDD]">{brainstormResult.conceptSeed}</p>
                <p className="text-xs text-[#F2EBDD]/85">
                  <strong className="text-[#C7A56B]">Direction:</strong> {brainstormResult.visualOrSonicDirection}
                </p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-[#F2EBDD]/85">
                  {brainstormResult.executionPlan.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
                <p className="text-xs font-mono text-[#D0FF24]">Tip: {brainstormResult.constraintTip}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* TYPE B: MOTIVA CREATIVE PROMPTS */}
      <section className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-mono text-[#B43318]">
            Type B · Platform-Created Practice Activities (Not competitions)
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold">MOTIVA Creative Prompts</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {motivaPrompts.map((item) => {
            const active = selectedChallenge.id === item.id;
            return (
              <article
                key={item.id}
                className={`border transition-colors flex flex-col justify-between bg-[#F2EBDD] ${
                  active ? 'border-[#141414] ring-1 ring-[#141414]' : 'border-[#141414]/20 hover:border-[#141414]'
                }`}
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden border-b border-[#141414]/15">
                    <SafeImage
                      src={item.artworkUrl}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 sm:p-5 space-y-2">
                    <p className="text-xs font-mono text-[#B43318]">MOTIVA Prompt · {item.duration}</p>
                    <h3 className="font-display text-xl font-bold">{item.title}</h3>
                    <p className="text-sm text-[#141414]/80 leading-relaxed">{item.description}</p>
                  </div>
                </div>
                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-mono text-[#141414]/70">{item.discipline}</span>
                  <button
                    type="button"
                    onClick={() => handleSelectChallenge(item)}
                    className="min-h-[44px] px-4 py-2 text-xs font-bold bg-[#141414] text-[#D0FF24] whitespace-nowrap"
                  >
                    {active ? 'Open Above' : 'Open Studio Brief'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* TYPE A: OFFICIAL CREATIVE OPPORTUNITIES */}
      <section className="space-y-6 pt-4 border-t border-[#141414]/15">
        <div className="space-y-1">
          <p className="text-xs font-mono text-[#3B5A51]">
            Type A · Third-Party Open Calls with Organiser &amp; Official Source
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold">Official Creative Opportunities</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {officialCalls.map((item) => {
            const url = sanitizeExternalUrl(item.sourceUrl);
            return (
              <article
                key={item.id}
                className="border border-[#141414]/20 p-5 sm:p-6 bg-[#F2EBDD] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#3B5A51]">
                    <span>
                      {item.category} · {item.organiser}
                    </span>
                    {item.isDemo && <span className="text-[#5038D4] font-semibold">Demo listing</span>}
                  </div>
                  <h3 className="font-display text-xl font-bold">{item.title}</h3>
                  <p className="text-sm text-[#141414]/80 leading-relaxed">{item.description}</p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#141414]/12">
                  <button
                    type="button"
                    onClick={() => handleSelectChallenge(item)}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold border border-[#141414] hover:bg-[#141414]/5"
                  >
                    Inspect Checklist &amp; Brainstorm
                  </button>
                  {url && (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-4"
                    >
                      <span>Official Source</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
