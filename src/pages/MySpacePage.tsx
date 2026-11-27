import React, { useMemo } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Calendar, Compass, Layers, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OpportunityCard } from '../components/OpportunityCard';
import { useMotiva } from '../context/MotivaContext';
import { SEED_CHALLENGES } from '../data/seedData';
import { formatDeadlineLabel, isOpportunityExpired } from '../utils/expiry';

export function MySpacePage() {
  const {
    mode,
    firebaseUser,
    signInWithGoogle,
    signOutUser,
    profile,
    opportunities,
    savedOpportunities,
    recentlyViewedIds,
    activeChallengeIds,
    challengeChecklists,
    eligibilityChecklistState,
  } = useMotiva();

  const recommended = useMemo(() => {
    if (!profile) return [];
    const disc = profile.creativeDNA?.disciplines || [];
    const skills = (profile.skills || []).map((s) => s.toLowerCase());
    return opportunities
      .filter((opp) => {
        const discMatch = opp.disciplines.some((d) => disc.includes(d));
        const skillMatch = opp.skills.some((s) => skills.includes(s.toLowerCase()));
        return discMatch || skillMatch;
      })
      .slice(0, 3);
  }, [opportunities, profile]);

  const upcomingDeadlines = useMemo(() => {
    const activeSaved = savedOpportunities.filter(
      (o) => !isOpportunityExpired(o.deadline, o.deadlineTimezone)
    );
    const pool = activeSaved.length > 0 ? activeSaved : opportunities.slice(0, 4);
    return [...pool].sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4);
  }, [savedOpportunities, opportunities]);

  const recentlyViewed = useMemo(() => {
    const map = new Map<string, (typeof opportunities)[number]>();
    opportunities.forEach((o) => map.set(o.id, o));
    savedOpportunities.forEach((o) => map.set(o.id, o));
    return recentlyViewedIds
      .map((id) => map.get(id))
      .filter((o): o is NonNullable<typeof o> => Boolean(o));
  }, [recentlyViewedIds, opportunities, savedOpportunities]);

  const activeChallenges = SEED_CHALLENGES.filter((c) => activeChallengeIds.includes(c.id));

  const checklistSummaries = useMemo(() => {
    const allMap = new Map<string, (typeof opportunities)[number]>();
    opportunities.forEach((o) => allMap.set(o.id, o));
    savedOpportunities.forEach((o) => allMap.set(o.id, o));

    return Object.entries(eligibilityChecklistState)
      .map(([oppId, statuses]) => {
        const opp = allMap.get(oppId);
        if (!opp) return null;
        const values = Object.values(statuses);
        return {
          opp,
          checked: values.length,
          total: opp.eligibility.length,
          met: values.filter((v) => v === 'met').length,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [eligibilityChecklistState, opportunities, savedOpportunities]);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 lg:py-14 space-y-8 sm:space-y-12">
      {/* Header */}
      <div className="border-b border-[#141414]/15 pb-6 sm:pb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#3B5A51]">
            My Space · {mode === 'connected' ? 'Connected Mode (Firebase synced)' : 'Demo Mode (Stored on this device only)'}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#141414]">
            {profile?.displayName ? `${profile.displayName}'s Studio Desk` : 'My Creative Space'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {mode === 'connected' && (
            firebaseUser ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold border border-[#141414]/25 hover:border-[#141414]"
              >
                Sign out ({firebaseUser.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-bold bg-[#141414] text-[#D0FF24]"
              >
                Sign in with Google to sync
              </button>
            )
          )}
          <Link
            to="/discover"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold border border-[#141414] hover:bg-[#141414]/5"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Return to Discovery</span>
          </Link>
        </div>
      </div>

      {/* Creative DNA Summary or Onboarding Invitation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-[#141414] bg-[#141414] text-[#F2EBDD] p-5 sm:p-9 space-y-5">
          {profile ? (
            <>
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-mono text-[#D0FF24]">Creative DNA Summary</p>
                <Link
                  to="/creative-dna"
                  className="min-h-[44px] inline-flex items-center text-xs font-mono underline hover:text-[#D0FF24]"
                >
                  Edit Creative DNA
                </Link>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">{profile.creativeDNA.headline}</h2>
              <p className="text-sm text-[#F2EBDD]/85 leading-relaxed">{profile.creativeDNA.summary}</p>
              <div className="pt-3 border-t border-[#F2EBDD]/15 flex flex-wrap gap-x-5 gap-y-2 text-xs font-mono text-[#C7A56B]">
                <span>Stage: {profile.experienceStage}</span>
                <span>Disciplines: {profile.creativeDNA.disciplines.join(', ')}</span>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-mono text-[#D0FF24]">New Creator Workspace</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Your Creative DNA is optional—build it whenever you want tailored matching
              </h2>
              <p className="text-sm text-[#F2EBDD]/80 leading-relaxed">
                You can save deadlines, test Playground prompts, and check opportunity requirements right away. Adding
                your Creative DNA unlocks personalised recommendations and a custom Growth Pathway.
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
                <Link
                  to="/creative-dna"
                  className="min-h-[46px] inline-flex items-center justify-center px-5 py-3 text-xs font-bold bg-[#D0FF24] text-[#141414]"
                >
                  Start Creative DNA
                </Link>
                <Link
                  to="/discover"
                  className="min-h-[46px] inline-flex items-center justify-center px-5 py-3 text-xs font-semibold border border-[#F2EBDD]/30"
                >
                  Browse Opportunities
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="lg:col-span-5 border border-[#141414]/20 p-5 sm:p-7 bg-[#F2EBDD] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-display text-lg font-bold">
              <Calendar className="w-4 h-4 text-[#B43318]" />
              <span>Upcoming Deadlines</span>
            </div>
            <span className="text-xs font-mono text-[#141414]/65">Africa/Accra</span>
          </div>
          <div className="divide-y divide-[#141414]/12">
            {upcomingDeadlines.map((opp) => (
              <Link
                key={opp.id}
                to={`/opportunity/${opp.id}`}
                className="py-3.5 min-h-[48px] flex flex-col sm:flex-row sm:items-start justify-between gap-1 sm:gap-3 group"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#141414] group-hover:underline break-words">{opp.title}</p>
                  <p className="text-xs text-[#141414]/65">{opp.organisation}</p>
                </div>
                <span className="text-xs font-mono text-[#141414] shrink-0">
                  {formatDeadlineLabel(opp.deadline, opp.deadlineTimezone)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Recommended Opportunities (only when Creative DNA exists) */}
      {profile && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-mono text-[#5038D4]">Based on your Creative DNA</p>
              <h2 className="font-display text-2xl font-bold">Recommended Opportunities</h2>
            </div>
            <Link
              to="/intelligence"
              className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Run full AI Matchmaker</span>
            </Link>
          </div>

          {recommended.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {recommended.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          ) : (
            <div className="border border-[#141414]/20 p-5 sm:p-6 text-sm text-[#141414]/75">
              No direct discipline overlap found in active listings right now. Try adjusting filters in{' '}
              <Link to="/discover" className="underline font-semibold">
                Discover
              </Link>
              .
            </div>
          )}
        </section>
      )}

      {/* Saved Opportunities (showing Expired indicator when expired!) */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5" />
            <h2 className="font-display text-2xl font-bold">Saved Opportunities ({savedOpportunities.length})</h2>
          </div>
          <Link to="/discover" className="min-h-[44px] inline-flex items-center text-xs font-semibold underline underline-offset-4">
            Find more
          </Link>
        </div>

        {savedOpportunities.length === 0 ? (
          <div className="border border-[#141414]/20 p-5 sm:p-8 text-sm text-[#141414]/75 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span>You have not bookmarked any opportunities yet. Save deadlines while browsing to track them here.</span>
            <Link
              to="/discover"
              className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-bold bg-[#141414] text-[#D0FF24] whitespace-nowrap"
            >
              Explore Discover
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {savedOpportunities.map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} showExpiredIndicator />
            ))}
          </div>
        )}
      </section>

      {/* Active Playground Challenges & Preparation Checklists */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <div className="border border-[#141414]/20 p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Active Creative Challenges</h2>
            <Link to="/playground" className="min-h-[44px] inline-flex items-center text-xs font-semibold underline">
              Open Playground
            </Link>
          </div>
          {activeChallenges.length === 0 ? (
            <p className="text-sm text-[#141414]/70">
              No active challenges tracked yet. Open any prompt in the Playground and click &ldquo;Track in My
              Space&rdquo;.
            </p>
          ) : (
            <div className="space-y-3">
              {activeChallenges.map((c) => {
                const done = (challengeChecklists[c.id] || []).length;
                return (
                  <div
                    key={c.id}
                    className="border border-[#141414]/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3"
                  >
                    <div>
                      <p className="font-display font-bold text-base">{c.title}</p>
                      <p className="text-xs font-mono text-[#141414]/65">
                        {done}/{c.checklist.length} checklist steps done
                      </p>
                    </div>
                    <Link
                      to="/playground"
                      className="min-h-[44px] inline-flex items-center text-xs font-semibold underline shrink-0"
                    >
                      Continue
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border border-[#141414]/20 p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Eligibility &amp; Prep Checklists</h2>
            <Link to="/growth-map" className="min-h-[44px] inline-flex items-center text-xs font-semibold underline">
              Growth Pathway
            </Link>
          </div>
          {checklistSummaries.length === 0 ? (
            <p className="text-sm text-[#141414]/70">
              Open any opportunity detail page to check eligibility criteria step by step.
            </p>
          ) : (
            <div className="space-y-3">
              {checklistSummaries.map(({ opp, checked, total, met }) => (
                <Link
                  key={opp.id}
                  to={`/opportunity/${opp.id}`}
                  className="border border-[#141414]/15 p-4 min-h-[52px] flex items-center justify-between gap-3 hover:border-[#141414]"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm break-words">{opp.title}</p>
                    <p className="text-xs font-mono text-[#3B5A51]">
                      {met} met · {checked}/{total} criteria reviewed
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recently Viewed & Growth Suggestions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 border-t border-[#141414]/15 pt-8">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-xl font-bold">Recently Viewed Opportunities</h2>
          {recentlyViewed.length === 0 ? (
            <p className="text-sm text-[#141414]/70">Opportunities you inspect will appear here for quick return.</p>
          ) : (
            <div className="divide-y divide-[#141414]/12 border border-[#141414]/15">
              {recentlyViewed.map((opp) => (
                <Link
                  key={opp.id}
                  to={`/opportunity/${opp.id}`}
                  className="p-4 min-h-[52px] flex items-center justify-between gap-4 hover:bg-[#141414]/5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm break-words">{opp.title}</p>
                    <p className="text-xs text-[#141414]/65">
                      {opp.organisation} · {opp.location}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 border border-[#141414]/20 p-5 sm:p-6 space-y-4 bg-[#F2EBDD]">
          <div className="flex items-center gap-2 font-display text-xl font-bold">
            <Layers className="w-4 h-4 text-[#5038D4]" />
            <span>Creative Growth Suggestions</span>
          </div>
          {profile?.creativeDNA.developmentDirections?.length ? (
            <ul className="space-y-2.5 text-sm text-[#141414]/85">
              {profile.creativeDNA.developmentDirections.map((d, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="font-mono text-xs text-[#5038D4] pt-0.5">0{i + 1}</span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#141414]/75">
              Generate your Creative DNA to unlock tailored stage-by-stage development pathways.
            </p>
          )}
          <Link
            to="/growth-map"
            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-[#6548F5] text-[#F2EBDD]"
          >
            <span>Open Visual Growth Pathway</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
