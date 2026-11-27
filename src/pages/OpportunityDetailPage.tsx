import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMotiva } from '../context/MotivaContext';
import { fetchOpportunityById, requestOpportunityDecode } from '../services/dataService';
import type { DecodedOpportunity, Opportunity } from '../types/motiva';
import { formatDeadlineLabel, formatReadableDate, isOpportunityExpired } from '../utils/expiry';
import { isExampleDemoUrl, sanitizeExternalUrl } from '../utils/validation';

export function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    opportunities,
    profile,
    savedIds,
    toggleBookmark,
    recordViewedOpportunity,
    eligibilityChecklistState,
    setEligibilityStepStatus,
  } = useMotiva();

  const [opportunity, setOpportunity] = useState<Opportunity | null>(
    () => opportunities.find((o) => o.id === id) || null
  );
  const [loading, setLoading] = useState(!opportunity);
  const [notFound, setNotFound] = useState(false);

  const [decoding, setDecoding] = useState(false);
  const [decoded, setDecoded] = useState<DecodedOpportunity | null>(null);
  const [decodeError, setDecodeError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    recordViewedOpportunity(id);

    const inContext = opportunities.find((o) => o.id === id);
    if (inContext) {
      setOpportunity(inContext);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void fetchOpportunityById(id).then((fetched) => {
      if (cancelled) return;
      if (!fetched) {
        setNotFound(true);
      } else {
        setOpportunity(fetched);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [id, opportunities, recordViewedOpportunity]);

  if (loading) {
    return (
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="h-80 border border-[#141414]/15 animate-pulse bg-[#141414]/5" />
      </div>
    );
  }

  if (notFound || !opportunity) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Opportunity Not Found</h1>
        <p className="text-sm text-[#141414]/80">
          This listing may have been removed or archived by the Editorial Desk.
        </p>
        <Link
          to="/discover"
          className="min-h-[44px] inline-flex items-center justify-center px-5 py-3 text-sm font-semibold bg-[#141414] text-[#D0FF24]"
        >
          Return to Discovery
        </Link>
      </div>
    );
  }

  const expired = isOpportunityExpired(opportunity.deadline, opportunity.deadlineTimezone);
  const isSaved = savedIds.includes(opportunity.id);
  const safeSourceUrl = sanitizeExternalUrl(opportunity.sourceUrl);
  const safeApplicationUrl = sanitizeExternalUrl(opportunity.applicationUrl);
  const checklistMap = eligibilityChecklistState[opportunity.id] || {};

  const metCount = Object.values(checklistMap).filter((v) => v === 'met').length;
  const confirmCount = Object.values(checklistMap).filter((v) => v === 'confirm').length;
  const unmetCount = Object.values(checklistMap).filter((v) => v === 'unmet').length;
  const uncheckedCount = Math.max(0, opportunity.eligibility.length - Object.keys(checklistMap).length);

  const handleDecode = async () => {
    setDecoding(true);
    setDecodeError(null);
    try {
      const result = await requestOpportunityDecode(opportunity, profile);
      setDecoded(result);
    } catch (err) {
      setDecodeError(err instanceof Error ? err.message : 'Unable to decode this opportunity right now.');
    } finally {
      setDecoding(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14 space-y-7 sm:space-y-10">
      {/* Breadcrumb & Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141414]/15 pb-4">
        <div className="flex items-center gap-2 text-xs font-mono text-[#141414]/75 min-w-0">
          <Link
            to="/discover"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-[#141414] font-semibold hover:underline shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Discover</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate">{opportunity.category}</span>
        </div>

        <button
          type="button"
          onClick={() => void toggleBookmark(opportunity.id)}
          className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border transition-colors shrink-0 ${
            isSaved
              ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
              : 'border-[#141414]/25 text-[#141414] hover:border-[#141414]'
          }`}
        >
          <Bookmark className="w-4 h-4 shrink-0" fill={isSaved ? 'currentColor' : 'none'} />
          <span>{isSaved ? 'Saved' : 'Save deadline'}</span>
        </button>
      </div>

      {/* Expired Banner */}
      {expired && (
        <div className="border border-[#FF6848] bg-[#FF6848]/10 p-4 sm:p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#B43318] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-display font-bold text-base text-[#141414]">
              This opportunity has expired and is no longer accepting active applications.
            </p>
            <p className="text-sm text-[#141414]/85">
              Deadline was {formatReadableDate(opportunity.deadline)} ({opportunity.deadlineTimezone}). Preserved here
              for editorial transparency and saved-list reference only.
            </p>
          </div>
        </div>
      )}

      {/* Demo Banner */}
      {opportunity.isDemo && (
        <div className="border border-[#6548F5]/30 bg-[#6548F5]/5 px-4 py-3 text-xs font-mono text-[#141414]/85 flex flex-wrap items-center justify-between gap-2">
          <span>
            Demonstration Listing · External links use example.org demonstration URLs rather than a live partner portal.
          </span>
          <span className="text-[#5038D4] font-semibold">Demo Record</span>
        </div>
      )}

      {/* Editorial Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Main Reading Column */}
        <div className="lg:col-span-7 space-y-8 sm:space-y-10 min-w-0">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#141414]/75">
              <span className="font-semibold text-[#141414]">{opportunity.category}</span>
              <span aria-hidden="true">·</span>
              <span>{opportunity.country}</span>
              <span aria-hidden="true">·</span>
              <span>{opportunity.location}</span>
              <span aria-hidden="true">·</span>
              <span>{opportunity.remoteMode}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#141414] [text-wrap:balance]">
              {opportunity.title}
            </h1>

            <p className="text-base sm:text-lg font-medium text-[#141414]/85">{opportunity.organisation}</p>

            {/* Mobile-First Key Status Strip: Deadline, Location, Verification & Explanation */}
            <div className="border border-[#141414]/20 bg-[#141414]/5 p-4 space-y-2.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className={expired ? 'text-[#B43318] font-bold' : 'text-[#141414] font-bold'}>
                  {expired
                    ? `Closed ${formatReadableDate(opportunity.deadline)}`
                    : `Deadline: ${formatDeadlineLabel(opportunity.deadline, opportunity.deadlineTimezone)}`}
                </span>
                <span className="text-[#3B5A51] font-semibold">
                  {opportunity.verificationStatus} · Checked {formatReadableDate(opportunity.lastCheckedAt)}
                </span>
              </div>
              <p className="text-xs text-[#141414]/80 leading-relaxed">
                <strong>Verification note:</strong> Editors checked the official source on{' '}
                {formatReadableDate(opportunity.lastCheckedAt)} ({opportunity.deadlineTimezone || 'Africa/Accra'}).
                Always confirm final terms on the official source page before submitting.
              </p>
            </div>

            {/* Mobile Primary Application Action (reachable early in vertical scroll) */}
            <div className="lg:hidden space-y-2.5">
              {expired ? (
                <div className="p-3.5 border border-[#B43318]/50 text-xs font-mono text-[#B43318]">
                  Official application action disabled because this deadline has passed.
                </div>
              ) : safeApplicationUrl ? (
                <a
                  href={safeApplicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-bold bg-[#141414] text-[#D0FF24]"
                >
                  <span>Open Official Application Page</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
              ) : null}
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handleDecode}
                disabled={decoding}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#6548F5] text-[#F2EBDD] hover:bg-[#5338D8] disabled:opacity-60 transition-colors"
              >
                {decoding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4 shrink-0" />}
                <span>{decoding ? 'Decoding opportunity...' : 'Decode this opportunity'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/intelligence?tab=prepare&opportunityId=${encodeURIComponent(opportunity.id)}`)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold border border-[#141414] text-[#141414] hover:bg-[#141414]/5 transition-colors"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>Prepare my next steps</span>
              </button>
            </div>
          </header>

          {/* AI Decoded Panel */}
          {decodeError && (
            <div className="border border-[#FF6848] bg-[#FF6848]/10 p-4 sm:p-5 text-sm text-[#141414]">
              {decodeError}
            </div>
          )}

          {decoded && (
            <section className="border border-[#6548F5] bg-[#141414] text-[#F2EBDD] p-5 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F2EBDD]/15 pb-3">
                <span className="text-xs font-mono text-[#D0FF24]">MOTIVA Opportunity Decoder</span>
                <span className="text-xs font-mono text-[#F2EBDD]/65">Grounded strictly in listing</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                <div>
                  <p className="text-xs font-mono text-[#C7A56B] mb-1">What is being offered</p>
                  <p className="text-[#F2EBDD]/90 leading-relaxed">{decoded.whatIsOffered}</p>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#C7A56B] mb-1">Who it is for</p>
                  <p className="text-[#F2EBDD]/90 leading-relaxed">{decoded.whoItIsFor}</p>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#C7A56B] mb-1">What you need</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#F2EBDD]/85">
                    {decoded.whatApplicantNeeds.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#C7A56B] mb-1">What could block an application</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#F2EBDD]/85">
                    {decoded.potentialBlockers.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="pt-3 border-t border-[#F2EBDD]/15 text-sm">
                <span className="font-mono text-xs text-[#D0FF24]">First step: </span>
                <span>{decoded.firstStep}</span>
              </div>
            </section>
          )}

          {/* Description */}
          <section className="space-y-3">
            <h2 className="font-display text-xl sm:text-2xl font-bold">Overview</h2>
            <p className="text-base text-[#141414]/85 leading-relaxed">{opportunity.description}</p>
            <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-[#141414]/70">
              <span>Disciplines: {opportunity.disciplines.join(', ')}</span>
              <span aria-hidden="true">·</span>
              <span>Skills: {opportunity.skills.join(', ')}</span>
            </div>
          </section>

          {/* Interactive Eligibility Checklist */}
          <section className="border border-[#141414]/20 p-4 sm:p-8 space-y-5 bg-[#F2EBDD]">
            <div className="space-y-1">
              <p className="text-xs font-mono text-[#3B5A51]">Stage 2 · Check the Fit</p>
              <h2 className="font-display text-xl sm:text-2xl font-bold">Eligibility Checklist</h2>
              <p className="text-xs text-[#141414]/75 leading-relaxed">
                This checklist is informational only and does not guarantee qualification. Review each requirement and
                confirm against the official source before applying.
              </p>
            </div>

            {!profile && (
              <div className="border border-[#141414]/15 bg-[#141414]/5 p-4 text-xs text-[#141414]/85 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>
                  Your Creative DNA profile is not set yet, so profile-based assumptions are marked as lacking profile
                  information.
                </span>
                <Link to="/creative-dna" className="font-semibold underline min-h-[36px] inline-flex items-center shrink-0">
                  Add Creative DNA
                </Link>
              </div>
            )}

            <div className="space-y-3">
              {opportunity.eligibility.map((req, index) => {
                const status = checklistMap[index];
                return (
                  <div
                    key={index}
                    className="border border-[#141414]/15 p-3.5 sm:p-4 flex flex-col gap-3"
                  >
                    <p className="text-sm text-[#141414] leading-relaxed">{req}</p>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => void setEligibilityStepStatus(opportunity.id, index, 'met')}
                        className={`min-h-[44px] px-2 py-2 text-xs font-semibold border transition-colors text-center ${
                          status === 'met'
                            ? 'bg-[#3B5A51] text-[#F2EBDD] border-[#3B5A51]'
                            : 'border-[#141414]/25 text-[#141414]/80 hover:border-[#141414]'
                        }`}
                      >
                        Met
                      </button>
                      <button
                        type="button"
                        onClick={() => void setEligibilityStepStatus(opportunity.id, index, 'confirm')}
                        className={`min-h-[44px] px-2 py-2 text-xs font-semibold border transition-colors text-center ${
                          status === 'confirm'
                            ? 'bg-[#C7A56B] text-[#141414] border-[#C7A56B]'
                            : 'border-[#141414]/25 text-[#141414]/80 hover:border-[#141414]'
                        }`}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => void setEligibilityStepStatus(opportunity.id, index, 'unmet')}
                        className={`min-h-[44px] px-2 py-2 text-xs font-semibold border transition-colors text-center ${
                          status === 'unmet'
                            ? 'bg-[#FF6848] text-[#141414] border-[#FF6848]'
                            : 'border-[#141414]/25 text-[#141414]/80 hover:border-[#141414]'
                        }`}
                      >
                        Unmet
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Checklist summary */}
            <div className="pt-3 border-t border-[#141414]/15 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="flex items-center gap-1.5 text-[#3B5A51]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Met: {metCount}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#141414]/85">
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>Confirm: {confirmCount}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#B43318]">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>Unmet: {unmetCount}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#141414]/70">
                <span>Profile/Unchecked: {uncheckedCount}</span>
              </div>
            </div>
          </section>

          {/* Qualifications, Experience & Instructions */}
          <section className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold mb-2">Required Qualifications</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-[#141414]/85 leading-relaxed">
                {opportunity.qualifications.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold mb-2">Experience Requirements</h2>
              <p className="text-sm sm:text-base text-[#141414]/85 leading-relaxed">
                {opportunity.experienceRequirements}
              </p>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold mb-2">Application Instructions</h2>
              <p className="text-sm sm:text-base text-[#141414]/85 leading-relaxed">
                {opportunity.applicationInstructions}
              </p>
              <p className="mt-2 text-xs font-mono text-[#141414]/65">
                MOTIVA does not collect CVs, certificates, or identity documents. Apply directly with the organiser.
              </p>
            </div>
          </section>
        </div>

        {/* Right Source & Action Sidebar */}
        <aside className="lg:col-span-5 space-y-6 min-w-0">
          <div className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-5 sm:p-7 space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-mono text-[#D0FF24]">Stage 3 · Take Action</p>
              <p className="font-display text-2xl font-bold">
                {expired ? 'Application Closed' : formatDeadlineLabel(opportunity.deadline, opportunity.deadlineTimezone)}
              </p>
              <p className="text-xs font-mono text-[#F2EBDD]/70">
                Timezone: {opportunity.deadlineTimezone || 'Africa/Accra'}
              </p>
            </div>

            {expired ? (
              <div className="p-4 border border-[#FF6848]/60 text-xs font-mono text-[#FF6848]">
                Official application action disabled because this deadline has passed.
              </div>
            ) : safeApplicationUrl ? (
              <div className="space-y-2">
                <a
                  href={safeApplicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-bold bg-[#D0FF24] text-[#141414] hover:bg-[#c3ef20] transition-colors"
                >
                  <span>Open Official Application Page</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
                {isExampleDemoUrl(safeApplicationUrl) && (
                  <p className="text-xs font-mono text-[#F2EBDD]/70">
                    Demonstration placeholder link (example.org) for testing the official application flow.
                  </p>
                )}
              </div>
            ) : (
              <div className="p-4 border border-[#F2EBDD]/20 text-xs text-[#F2EBDD]/80">
                No direct application URL has been verified for this listing. Check the official source link below.
              </div>
            )}

            <button
              type="button"
              onClick={() => void toggleBookmark(opportunity.id)}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold border border-[#F2EBDD]/30 text-[#F2EBDD] hover:border-[#F2EBDD] transition-colors"
            >
              <Bookmark className="w-4 h-4 shrink-0" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Saved to My Space' : 'Save Deadline to My Space'}</span>
            </button>
          </div>

          {/* Source & Verification Dossier (stacks cleanly on 320px mobile) */}
          <div className="border border-[#141414]/20 p-5 sm:p-6 space-y-4 bg-[#F2EBDD]">
            <div className="flex items-center gap-2 text-xs font-mono text-[#3B5A51]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Official Source &amp; Verification Record</span>
            </div>

            <dl className="divide-y divide-[#141414]/12 text-sm">
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70 shrink-0">Official Source</dt>
                <dd className="font-medium sm:text-right break-words">{opportunity.sourceName}</dd>
              </div>
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70 shrink-0">Source Page</dt>
                <dd className="sm:text-right">
                  {safeSourceUrl ? (
                    <a
                      href={safeSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1.5 font-semibold underline underline-offset-4 hover:text-[#5038D4]"
                    >
                      <span>View official source</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-[#141414]/55">Not available</span>
                  )}
                </dd>
              </div>
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70 shrink-0">Application Link</dt>
                <dd className="sm:text-right font-mono text-xs break-all">
                  {safeApplicationUrl ? (
                    <a
                      href={safeApplicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-[#5038D4]"
                    >
                      {safeApplicationUrl}
                    </a>
                  ) : (
                    'Not specified'
                  )}
                </dd>
              </div>
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70 shrink-0">Verification Status</dt>
                <dd className="font-mono font-semibold text-[#3B5A51]">{opportunity.verificationStatus}</dd>
              </div>
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70 shrink-0">Publication Status</dt>
                <dd className="font-mono">{expired ? 'Published (Expired)' : opportunity.publicationStatus}</dd>
              </div>
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70 shrink-0">Date Discovered</dt>
                <dd className="font-mono">{formatReadableDate(opportunity.dateDiscovered)}</dd>
              </div>
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70 shrink-0">Last Checked</dt>
                <dd className="font-mono">{formatReadableDate(opportunity.lastCheckedAt)}</dd>
              </div>
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                <dt className="text-[#141414]/70 shrink-0">Education / Experience</dt>
                <dd className="sm:text-right text-xs">
                  {opportunity.educationLevel} · {opportunity.experienceLevel}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
