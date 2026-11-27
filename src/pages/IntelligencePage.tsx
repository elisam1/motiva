import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  FileText,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMotiva } from '../context/MotivaContext';
import {
  requestOpportunityDecode,
  requestOpportunityMatches,
  streamAiEndpoint,
} from '../services/dataService';
import type {
  CoachMessage,
  DecodedOpportunity,
  MatchRecommendation,
} from '../types/motiva';

type IntelligenceTab = 'matchmaker' | 'decoder' | 'coach' | 'prepare';

const COACH_SUGGESTIONS = [
  'Help me develop a 3-minute documentary concept about craftspeople in Kumasi.',
  'I am a graphic designer building a civic typography portfolio—what project should I make next?',
  'Brainstorm a sonic storytelling piece combining field recordings and Afrobeats percussion.',
];

const PREP_TASKS = [
  'Personal statement brainstorming',
  'Motivation letter structure',
  'Portfolio project description',
  'Professional biography draft',
  'Interview preparation questions',
  'Application preparation checklist',
];

export function IntelligencePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile, opportunities } = useMotiva();

  const initialTab = (searchParams.get('tab') as IntelligenceTab) || 'matchmaker';
  const initialOppId = searchParams.get('opportunityId') || opportunities[0]?.id || '';

  const [activeTab, setActiveTab] = useState<IntelligenceTab>(
    ['matchmaker', 'decoder', 'coach', 'prepare'].includes(initialTab) ? initialTab : 'matchmaker'
  );

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyText = (id: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // A. Matchmaker state
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchResult, setMatchResult] = useState<{
    overview: string;
    recommendations: MatchRecommendation[];
    alternativeDirections: string[];
  } | null>(null);

  // B. Decoder state
  const [selectedOppId, setSelectedOppId] = useState<string>(initialOppId);
  const [decodeLoading, setDecodeLoading] = useState(false);
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [decodedResult, setDecodedResult] = useState<DecodedOpportunity | null>(null);

  useEffect(() => {
    if (!selectedOppId && opportunities.length > 0) {
      setSelectedOppId(opportunities[0].id);
    }
  }, [opportunities, selectedOppId]);

  // C. Creative Coach state
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([]);
  const [coachInput, setCoachInput] = useState('');
  const [coachStreaming, setCoachStreaming] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  // D. Application Preparation state
  const [prepTaskType, setPrepTaskType] = useState(PREP_TASKS[1]);
  const [prepOppId, setPrepOppId] = useState<string>(initialOppId);
  const [prepNotes, setPrepNotes] = useState(profile?.experienceDescription || '');
  const [prepOutput, setPrepOutput] = useState('');
  const [prepStreaming, setPrepStreaming] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);

  const selectTab = (tab: IntelligenceTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleRunMatchmaker = async () => {
    if (!profile) return;
    setMatchLoading(true);
    setMatchError(null);
    try {
      const res = await requestOpportunityMatches(profile);
      setMatchResult(res);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Unable to evaluate matches.');
    } finally {
      setMatchLoading(false);
    }
  };

  const handleRunDecoder = async () => {
    const target = opportunities.find((o) => o.id === selectedOppId);
    if (!target) return;
    setDecodeLoading(true);
    setDecodeError(null);
    try {
      const res = await requestOpportunityDecode(target, profile);
      setDecodedResult(res);
    } catch (err) {
      setDecodeError(err instanceof Error ? err.message : 'Unable to decode opportunity.');
    } finally {
      setDecodeLoading(false);
    }
  };

  const handleSendCoach = async (promptOverride?: string) => {
    const text = (promptOverride ?? coachInput).trim();
    if (!text || coachStreaming) return;
    setCoachError(null);

    const userMsg: CoachMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    const assistantId = `a-${Date.now()}`;
    const placeholder: CoachMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...coachMessages, userMsg];
    setCoachMessages([...nextHistory, placeholder]);
    if (!promptOverride) setCoachInput('');
    setCoachStreaming(true);

    try {
      await streamAiEndpoint(
        '/api/ai/coach',
        {
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          profile,
        },
        (accumulated) => {
          setCoachMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m))
          );
        }
      );
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Creative Coach encountered an error.');
      setCoachMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setCoachStreaming(false);
    }
  };

  const handleRunPrep = async () => {
    if (prepStreaming) return;
    setPrepError(null);
    setPrepOutput('');
    setPrepStreaming(true);

    try {
      await streamAiEndpoint(
        '/api/ai/prepare',
        {
          taskType: prepTaskType,
          userExperienceNotes: prepNotes,
          opportunityId: prepOppId || undefined,
          profile,
        },
        (accumulated) => {
          setPrepOutput(accumulated);
        }
      );
    } catch (err) {
      setPrepError(err instanceof Error ? err.message : 'Application Preparation encountered an error.');
    } finally {
      setPrepStreaming(false);
    }
  };

  const tabs: { id: IntelligenceTab; label: string; icon: React.ReactNode }[] = [
    { id: 'matchmaker', label: 'A. Matchmaker', icon: <Sparkles className="w-4 h-4 shrink-0" /> },
    { id: 'decoder', label: 'B. Decoder', icon: <Cpu className="w-4 h-4 shrink-0" /> },
    { id: 'coach', label: 'C. Creative Coach', icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
    { id: 'prepare', label: 'D. Application Prep', icon: <FileText className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14 space-y-6 sm:space-y-8">
      <div className="border-b border-[#141414]/15 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#5038D4]">MOTIVA Intelligence · Server-side Gemini 4</p>
          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#141414]">
            Creative Intelligence Workspace
          </h1>
          <p className="text-sm sm:text-base text-[#141414]/80 max-w-2xl">
            Every recommendation and breakdown is anchored in real active listings and your own Creative DNA—never
            invented deadlines, fake match percentages, or fabricated credentials.
          </p>
        </div>

        <Link
          to="/growth-map"
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4 text-[#141414] hover:text-[#5038D4] whitespace-nowrap self-start lg:self-auto"
        >
          <span>Open Creative Growth Pathway</span>
          <ArrowUpRight className="w-4 h-4 shrink-0" />
        </Link>
      </div>

      {/* Horizontally Scrollable Mode Tabs on Mobile */}
      <div
        className="-mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap"
        role="tablist"
        aria-label="MOTIVA Intelligence modules"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(tab.id)}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                  : 'bg-[#F2EBDD] text-[#141414]/85 border-[#141414]/20 hover:border-[#141414]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* A. OPPORTUNITY MATCHMAKER */}
      {activeTab === 'matchmaker' && (
        <section className="space-y-6">
          {!profile ? (
            <div className="border border-[#6548F5]/40 bg-[#141414] text-[#F2EBDD] p-6 sm:p-10 space-y-5">
              <p className="text-xs font-mono text-[#D0FF24]">Personalisation Invitation</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold max-w-xl">
                Create a Creative DNA profile to unlock grounded opportunity matching
              </h2>
              <p className="text-sm text-[#F2EBDD]/85 max-w-xl leading-relaxed">
                Public discovery is always open without signing up. When you complete Creative DNA, MOTIVA compares
                your disciplines, stage, and location against real published opportunities and highlights unknown
                eligibility gaps transparently.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  to="/creative-dna"
                  className="min-h-[48px] inline-flex items-center justify-center px-5 py-3 text-sm font-bold bg-[#D0FF24] text-[#141414]"
                >
                  Build Creative DNA
                </Link>
                <Link
                  to="/discover"
                  className="min-h-[48px] inline-flex items-center justify-center px-5 py-3 text-sm font-semibold border border-[#F2EBDD]/30 text-[#F2EBDD]"
                >
                  Browse Discover Instead
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="border border-[#141414]/20 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F2EBDD]">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#3B5A51]">
                    Evaluating {opportunities.length} active published opportunities against{' '}
                    {profile.displayName || 'your Creative DNA'}
                  </p>
                  <p className="font-display text-lg font-bold">{profile.creativeDNA.headline}</p>
                </div>
                <button
                  type="button"
                  disabled={matchLoading}
                  onClick={() => void handleRunMatchmaker()}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-[#141414] text-[#D0FF24] disabled:opacity-60 whitespace-nowrap"
                >
                  {matchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 shrink-0" />}
                  <span>{matchLoading ? 'Evaluating fit...' : 'Run AI Opportunity Matchmaker'}</span>
                </button>
              </div>

              {matchError && (
                <div className="border border-[#FF6848] bg-[#FF6848]/10 p-4 sm:p-5 text-sm">{matchError}</div>
              )}

              {matchResult && (
                <div className="space-y-6">
                  <div className="border border-[#141414]/15 p-5 sm:p-6 bg-[#141414] text-[#F2EBDD] space-y-2">
                    <p className="text-xs font-mono text-[#D0FF24]">Matchmaker Synthesis</p>
                    <p className="text-sm sm:text-base leading-relaxed">{matchResult.overview}</p>
                  </div>

                  {matchResult.recommendations.length > 0 ? (
                    <div className="grid grid-cols-1 gap-5">
                      {matchResult.recommendations.map((rec) => (
                        <div
                          key={rec.opportunityId}
                          className="border border-[#141414]/20 p-5 sm:p-6 space-y-4 bg-[#F2EBDD]"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#141414]/12 pb-4">
                            <div>
                              <p className="text-xs font-mono text-[#5038D4] font-semibold">{rec.relevanceTier}</p>
                              <Link
                                to={`/opportunity/${rec.opportunityId}`}
                                className="font-display text-xl font-bold hover:underline"
                              >
                                {rec.title}
                              </Link>
                              <p className="text-sm text-[#141414]/75">{rec.organisation}</p>
                            </div>
                            <Link
                              to={`/opportunity/${rec.opportunityId}`}
                              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#141414] text-[#D0FF24] shrink-0"
                            >
                              <span>Open Opportunity</span>
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                            </Link>
                          </div>

                          <p className="text-sm text-[#141414]/85 leading-relaxed">{rec.whyRelevant}</p>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div className="border border-[#141414]/15 p-4 space-y-1.5">
                              <p className="font-mono font-semibold text-[#3B5A51]">Apparently Matched</p>
                              <ul className="list-disc pl-4 space-y-1 text-[#141414]/85">
                                {rec.matchedRequirements.length > 0 ? (
                                  rec.matchedRequirements.map((item, i) => <li key={i}>{item}</li>)
                                ) : (
                                  <li>Topical interest alignment only</li>
                                )}
                              </ul>
                            </div>
                            <div className="border border-[#141414]/15 p-4 space-y-1.5">
                              <p className="font-mono font-semibold text-[#8A6A30]">Unknown / Confirm</p>
                              <ul className="list-disc pl-4 space-y-1 text-[#141414]/85">
                                {rec.unknownRequirements.length > 0 ? (
                                  rec.unknownRequirements.map((item, i) => <li key={i}>{item}</li>)
                                ) : (
                                  <li>Verify full criteria on official source</li>
                                )}
                              </ul>
                            </div>
                            <div className="border border-[#141414]/15 p-4 space-y-1.5">
                              <p className="font-mono font-semibold text-[#B43318]">Apparently Unmet</p>
                              <ul className="list-disc pl-4 space-y-1 text-[#141414]/85">
                                {rec.unmetRequirements.length > 0 ? (
                                  rec.unmetRequirements.map((item, i) => <li key={i}>{item}</li>)
                                ) : (
                                  <li>No obvious blockers identified</li>
                                )}
                              </ul>
                            </div>
                          </div>

                          <p className="text-xs font-mono text-[#141414]/80 pt-1">
                            Next step: {rec.nextAction}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="border border-[#141414]/20 p-6 space-y-3">
                      <p className="font-display font-bold">Alternative Directions</p>
                      <ul className="list-disc pl-5 text-sm space-y-1">
                        {matchResult.alternativeDirections.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* B. OPPORTUNITY DECODER */}
      {activeTab === 'decoder' && (
        <section className="space-y-6">
          <div className="border border-[#141414]/20 p-5 sm:p-6 bg-[#F2EBDD] flex flex-col md:flex-row gap-4 items-stretch md:items-end">
            <label className="flex-1 space-y-1.5 text-xs font-mono">
              <span>Select an active published opportunity to decode</span>
              <select
                value={selectedOppId}
                onChange={(e) => setSelectedOppId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              >
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title} — {o.organisation}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={decodeLoading || !selectedOppId}
              onClick={() => void handleRunDecoder()}
              className="min-h-[46px] px-6 py-3 text-sm font-bold bg-[#6548F5] text-[#F2EBDD] hover:bg-[#5338D8] disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {decodeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4 shrink-0" />}
              <span>{decodeLoading ? 'Decoding...' : 'Decode Opportunity'}</span>
            </button>
          </div>

          {decodeError && <div className="border border-[#FF6848] bg-[#FF6848]/10 p-4 sm:p-5 text-sm">{decodeError}</div>}

          {decodedResult && (
            <div className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-5 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EBDD]/15 pb-4">
                <div>
                  <p className="text-xs font-mono text-[#D0FF24]">Plain-Language Opportunity Decoder</p>
                  <p className="text-xs text-[#F2EBDD]/70">
                    Every point comes strictly from the stored listing record.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText('decoded', JSON.stringify(decodedResult, null, 2))}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[#F2EBDD]/25 hover:border-[#D0FF24]"
                >
                  {copiedId === 'decoded' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'decoded' ? 'Copied' : 'Copy breakdown'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <p className="text-xs font-mono text-[#C7A56B] mb-1">1. What is being offered?</p>
                  <p className="text-[#F2EBDD]/90 leading-relaxed">{decodedResult.whatIsOffered}</p>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#C7A56B] mb-1">2. Who it is for?</p>
                  <p className="text-[#F2EBDD]/90 leading-relaxed">{decodedResult.whoItIsFor}</p>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#C7A56B] mb-1">3. What does the applicant need?</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#F2EBDD]/85">
                    {decodedResult.whatApplicantNeeds.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#C7A56B] mb-1">4. Eligibility conditions</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#F2EBDD]/85">
                    {decodedResult.eligibilityConditions.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#FF6848] mb-1">5. What could prevent an application?</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#F2EBDD]/85">
                    {decodedResult.potentialBlockers.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-mono text-[#C7A56B] mb-1">6. Deadline</p>
                    <p className="text-[#F2EBDD]/90">{decodedResult.deadlineSummary}</p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[#D0FF24] mb-1">7. What should you do first?</p>
                    <p className="text-[#F2EBDD]/90">{decodedResult.firstStep}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* C. CREATIVE COACH */}
      {activeTab === 'coach' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-4 border border-[#141414]/20 p-5 sm:p-6 space-y-4 bg-[#F2EBDD] h-fit">
            <div className="space-y-1">
              <p className="text-xs font-mono text-[#B43318]">Creative Coach</p>
              <h2 className="font-display text-xl font-bold">Suggested Starting Prompts</h2>
              <p className="text-xs text-[#141414]/80 leading-relaxed">
                Explore film concepts, design directions, music experiments, or creative business models.
              </p>
            </div>
            <div className="space-y-2.5">
              {COACH_SUGGESTIONS.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void handleSendCoach(s)}
                  className="w-full min-h-[44px] text-left p-3.5 text-xs sm:text-sm border border-[#141414]/20 hover:border-[#141414] hover:bg-[#141414]/5 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </aside>

          <div className="lg:col-span-8 border border-[#141414]/20 bg-[#F2EBDD] flex flex-col min-h-[420px] sm:min-h-[520px]">
            <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[520px]">
              {coachMessages.length === 0 ? (
                <div className="py-10 text-center space-y-2 text-[#141414]/70">
                  <p className="font-display text-xl font-bold text-[#141414]">
                    Bring a rough idea, discipline, or creative block
                  </p>
                  <p className="text-sm max-w-md mx-auto">
                    Ask a question or pick one of the suggested prompts to start a structured creative session.
                  </p>
                </div>
              ) : (
                coachMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-4 sm:p-5 border ${
                      msg.role === 'user'
                        ? 'border-[#141414]/20 bg-[#141414]/5 ml-3 sm:ml-8'
                        : 'border-[#141414] bg-[#141414] text-[#F2EBDD] mr-2 sm:mr-4'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 text-xs font-mono">
                      <span className={msg.role === 'assistant' ? 'text-[#D0FF24]' : 'text-[#141414]/70'}>
                        {msg.role === 'assistant' ? 'MOTIVA Creative Coach' : 'You'}
                      </span>
                      {msg.role === 'assistant' && msg.content && (
                        <button
                          type="button"
                          onClick={() => copyText(msg.id, msg.content)}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2 text-[#F2EBDD]/80 hover:text-[#D0FF24]"
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                        </button>
                      )}
                    </div>
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">
                      {msg.content || (
                        <span className="inline-flex items-center gap-2 text-[#D0FF24] font-mono text-xs">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Thinking through creative direction...
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {coachError && (
              <div className="mx-4 sm:mx-6 mb-3 border border-[#FF6848] bg-[#FF6848]/10 p-3 text-xs">{coachError}</div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendCoach();
              }}
              className="p-3 sm:p-4 border-t border-[#141414]/15 flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={coachInput}
                onChange={(e) => setCoachInput(e.target.value)}
                placeholder="Describe your creative project idea, theme, or constraint..."
                className="flex-1 min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#F2EBDD] border border-[#141414]/25 focus:border-[#141414] focus:outline-none"
              />
              <button
                type="submit"
                disabled={coachStreaming || !coachInput.trim()}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-[#141414] text-[#D0FF24] disabled:opacity-50"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {/* D. APPLICATION PREPARATION ASSISTANT */}
      {activeTab === 'prepare' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 border border-[#141414]/20 p-5 sm:p-6 space-y-5 bg-[#F2EBDD]">
            <div className="space-y-1">
              <p className="text-xs font-mono text-[#3B5A51]">Application Preparation Assistant</p>
              <h2 className="font-display text-xl font-bold">Prepare Without Fabricating Details</h2>
              <p className="text-xs text-[#141414]/80 leading-relaxed">
                MOTIVA drafts only from real projects and experience notes you provide below. We never upload documents
                or submit applications on your behalf.
              </p>
            </div>

            <label className="block space-y-1.5 text-xs font-mono">
              <span>Preparation Type</span>
              <select
                value={prepTaskType}
                onChange={(e) => setPrepTaskType(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              >
                {PREP_TASKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-mono">
              <span>Target Opportunity (Optional)</span>
              <select
                value={prepOppId}
                onChange={(e) => setPrepOppId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              >
                <option value="">General creative application prep</option>
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title} ({o.organisation})
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-mono">
              <span>Your Real Projects, Skills &amp; Experience Notes</span>
              <textarea
                rows={5}
                value={prepNotes}
                onChange={(e) => setPrepNotes(e.target.value)}
                placeholder="Describe 1–3 real projects you built, tools you used, and why this opportunity matters to your growth..."
                className="w-full px-3 py-2.5 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
              />
            </label>

            <button
              type="button"
              disabled={prepStreaming || prepNotes.trim().length < 10}
              onClick={() => void handleRunPrep()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-[#141414] text-[#D0FF24] disabled:opacity-50"
            >
              {prepStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4 shrink-0" />}
              <span>{prepStreaming ? 'Drafting structured guide...' : 'Generate Preparation Draft'}</span>
            </button>
          </div>

          <div className="lg:col-span-7 border border-[#141414] bg-[#141414] text-[#F2EBDD] p-5 sm:p-8 flex flex-col justify-between min-h-[380px] sm:min-h-[460px]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F2EBDD]/15 pb-3">
                <span className="text-xs font-mono text-[#D0FF24]">{prepTaskType}</span>
                {prepOutput && (
                  <button
                    type="button"
                    onClick={() => copyText('prep', prepOutput)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#F2EBDD]/25 hover:border-[#D0FF24]"
                  >
                    {copiedId === 'prep' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'prep' ? 'Copied' : 'Copy text'}</span>
                  </button>
                )}
              </div>

              {prepError && (
                <div className="border border-[#FF6848] bg-[#FF6848]/15 p-4 text-xs text-[#F2EBDD]">
                  {prepError}
                </div>
              )}

              {prepOutput ? (
                <div className="text-sm leading-relaxed whitespace-pre-wrap text-[#F2EBDD]/90">{prepOutput}</div>
              ) : (
                <p className="text-sm text-[#F2EBDD]/70 py-10">
                  Enter your real notes and tap Generate Preparation Draft. Any missing details will be marked as
                  editable placeholders for you to fill truthfully.
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
