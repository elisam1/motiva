import React, { useState } from 'react';
import { ArrowUpRight, CheckSquare, Loader2, Sparkles, Square } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useMotiva } from '../context/MotivaContext';
import { requestGrowthPathway } from '../services/dataService';
import type { GrowthStage } from '../types/motiva';

export function GrowthMapPage() {
  const { profile, opportunities, growthChecklistState, toggleGrowthChecklistItem } = useMotiva();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [disclaimer, setDisclaimer] = useState<string>(
    'AI-generated creative growth suggestions for planning your practice. They are not guaranteed career outcomes or accredited qualifications.'
  );
  const [stages, setStages] = useState<GrowthStage[]>([]);

  const handleGeneratePathway = async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const res = await requestGrowthPathway(profile);
      setDisclaimer(res.disclaimer);
      setStages(res.stages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate growth pathway.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 lg:py-14 space-y-7 sm:space-y-10">
      <div className="border-b border-[#141414]/15 pb-6 sm:pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#5038D4]">Creative Growth Pathway · AI-Suggested Progression</p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#141414]">
            Your Development Map
          </h1>
          <p className="text-sm sm:text-base text-[#141414]/75 max-w-2xl">
            Step-by-step skill, portfolio, and real opportunity suggestions built around your Creative DNA.
          </p>
        </div>

        {profile && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGeneratePathway()}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-[#141414] text-[#D0FF24] disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{stages.length > 0 ? 'Regenerate Pathway' : 'Generate Growth Pathway'}</span>
          </button>
        )}
      </div>

      {/* Explicit AI Suggestion Disclaimer */}
      <div className="border border-[#141414]/20 bg-[#141414]/5 p-4 text-xs font-mono text-[#141414]/85">
        {disclaimer}
      </div>

      {!profile ? (
        <div className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-6 sm:p-12 space-y-5">
          <p className="text-xs font-mono text-[#D0FF24]">Creative DNA Required for Personalised Map</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold max-w-xl">
            Tell MOTIVA your disciplines and stage to map out a tailored pathway
          </h2>
          <p className="text-sm text-[#F2EBDD]/80 max-w-xl leading-relaxed">
            Once your Creative DNA is saved, Gemini maps 4 practical development stages connected to real active
            opportunities in the catalogue.
          </p>
          <Link
            to="/creative-dna"
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center px-5 py-3 text-sm font-bold bg-[#D0FF24] text-[#141414]"
          >
            Create Your Creative DNA
          </Link>
        </div>
      ) : (
        <>
          {error && <div className="border border-[#FF6848] bg-[#FF6848]/10 p-5 text-sm">{error}</div>}

          {stages.length === 0 && !loading && (
            <div className="border border-[#141414]/20 p-6 sm:p-10 text-center space-y-4">
              <p className="font-display text-2xl font-bold">Ready to chart your next 4 stages</p>
              <p className="text-sm text-[#141414]/75 max-w-lg mx-auto">
                Profile loaded: <strong>{profile.creativeDNA.headline}</strong> ({profile.experienceStage}). Click
                &ldquo;Generate Growth Pathway&rdquo; above to build your interactive roadmap.
              </p>
            </div>
          )}

          <div className="space-y-6">
            {stages.map((stage, idx) => {
              const linkedOpps = opportunities.filter((o) => stage.relatedOpportunityIds.includes(o.id));
              return (
                <motion.article
                  key={stage.stageNumber}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.06 }}
                  className="border border-[#141414]/25 bg-[#F2EBDD] p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  <div className="lg:col-span-7 space-y-3">
                    <p className="text-xs font-mono text-[#5038D4] font-semibold">
                      Stage 0{stage.stageNumber} · Suggested Skill: {stage.suggestedSkill}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#141414]">{stage.title}</h2>
                    <p className="text-sm text-[#141414]/85 leading-relaxed">
                      <strong>Why it matters:</strong> {stage.whyItMatters}
                    </p>
                    <p className="text-sm text-[#141414]/85 leading-relaxed">
                      <strong>Suggested activity:</strong> {stage.suggestedActivity}
                    </p>

                    {linkedOpps.length > 0 && (
                      <div className="pt-3 space-y-2">
                        <p className="text-xs font-mono text-[#3B5A51]">Related Published Opportunities</p>
                        <div className="flex flex-wrap gap-3">
                          {linkedOpps.map((opp) => (
                            <Link
                              key={opp.id}
                              to={`/opportunity/${opp.id}`}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#141414] hover:bg-[#141414] hover:text-[#D0FF24] transition-colors"
                            >
                              <span>{opp.title}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#141414]/15 pt-4 lg:pt-0 lg:pl-6 space-y-2">
                    <p className="text-xs font-mono text-[#141414]/65">Completion Checklist</p>
                    <div className="space-y-1">
                      {stage.checklist.map((item, itemIdx) => {
                        const key = `stage-${stage.stageNumber}-${itemIdx}`;
                        const done = Boolean(growthChecklistState[key]);
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => void toggleGrowthChecklistItem(key)}
                            className="w-full min-h-[44px] py-2 text-left flex items-start gap-2.5 text-sm text-[#141414]/85"
                          >
                            {done ? (
                              <CheckSquare className="w-4 h-4 text-[#3B5A51] shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-[#141414]/45 shrink-0 mt-0.5" />
                            )}
                            <span className={done ? 'line-through text-[#141414]/50' : ''}>{item}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
