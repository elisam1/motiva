import React from 'react';
import { ArrowUpRight, Bookmark, CheckCircle2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMotiva } from '../context/MotivaContext';
import type { Opportunity } from '../types/motiva';
import { formatDeadlineLabel, formatReadableDate, isOpportunityExpired } from '../utils/expiry';
import { sanitizeExternalUrl } from '../utils/validation';

interface OpportunityCardProps {
  opportunity: Opportunity;
  showExpiredIndicator?: boolean;
}

export function OpportunityCard({ opportunity, showExpiredIndicator = false }: OpportunityCardProps) {
  const { savedIds, toggleBookmark } = useMotiva();
  const isSaved = savedIds.includes(opportunity.id);
  const expired = isOpportunityExpired(opportunity.deadline, opportunity.deadlineTimezone);
  const hasVerifiableSource = Boolean(sanitizeExternalUrl(opportunity.sourceUrl));

  return (
    <article className="group bg-[#F2EBDD] border border-[#141414]/20 hover:border-[#141414] transition-[border-color,transform] duration-150 md:hover:-translate-y-0.5 p-4 sm:p-6 flex flex-col justify-between gap-4">
      <div className="space-y-2.5">
        {/* Compact unboxed category & location line */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono text-[#141414]/75">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
            <span className="font-semibold text-[#141414]">{opportunity.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[160px] sm:max-w-none">{opportunity.location}</span>
            <span aria-hidden="true">·</span>
            <span>{opportunity.remoteMode}</span>
          </div>
          {opportunity.isDemo && (
            <span className="text-[#5038D4] font-semibold shrink-0">Demo</span>
          )}
        </div>

        {/* Title & Organisation */}
        <div>
          <Link
            to={`/opportunity/${opportunity.id}`}
            className="block font-display text-lg sm:text-xl font-bold leading-snug text-[#141414] group-hover:underline decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414]"
          >
            {opportunity.title}
          </Link>
          <p className="mt-1 text-sm font-medium text-[#141414]/80">{opportunity.organisation}</p>
        </div>

        <p className="text-sm text-[#141414]/80 leading-relaxed line-clamp-2 sm:line-clamp-3">
          {opportunity.description}
        </p>
      </div>

      <div className="pt-3.5 border-t border-[#141414]/12 space-y-3">
        {/* Deadline + Verified & Verifiable metadata */}
        <div className="space-y-1.5 text-xs font-mono">
          <p className={expired ? 'text-[#B43318] font-semibold' : 'text-[#141414] font-semibold'}>
            {expired && showExpiredIndicator
              ? `Expired · ${formatReadableDate(opportunity.deadline)}`
              : `Deadline: ${formatDeadlineLabel(opportunity.deadline, opportunity.deadlineTimezone)}`}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#3B5A51]">
            <span className="inline-flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{opportunity.verificationStatus}</span>
            </span>
            {hasVerifiableSource && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>Verifiable Source</span>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="text-[#141414]/65">Checked {formatReadableDate(opportunity.lastCheckedAt)}</span>
          </div>
        </div>

        {/* Thumb-friendly action row (44px+ hitboxes) */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            to={`/opportunity/${opportunity.id}`}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 sm:px-0 text-sm font-semibold text-[#141414] border border-[#141414]/20 sm:border-0 hover:text-[#5038D4] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414]"
          >
            <span>View Details</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" />
          </Link>

          <button
            type="button"
            onClick={() => void toggleBookmark(opportunity.id)}
            aria-label={isSaved ? `Remove ${opportunity.title} from saved` : `Save ${opportunity.title}`}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-4 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414] ${
              isSaved
                ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                : 'border-[#141414]/25 text-[#141414] hover:border-[#141414]'
            }`}
          >
            <Bookmark className="w-4 h-4 shrink-0" fill={isSaved ? 'currentColor' : 'none'} />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
