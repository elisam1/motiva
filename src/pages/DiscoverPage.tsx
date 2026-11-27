import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { OpportunityCard } from '../components/OpportunityCard';
import { useMotiva } from '../context/MotivaContext';
import {
  CREATIVE_DISCIPLINES,
  OPPORTUNITY_CATEGORIES,
  type Opportunity,
} from '../types/motiva';
import { getDaysRemaining, isOpportunityActive } from '../utils/expiry';

type SortOption = 'recently_published' | 'closing_soon' | 'recently_verified';

export function DiscoverPage() {
  const { opportunities, opportunitiesLoading, profile, lastExpiryCheckAt } = useMotiva();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'All';
  const initialDiscipline = searchParams.get('discipline') || 'All';

  const [activeCategory, setActiveCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState<string>(initialDiscipline);
  const [countryFilter, setCountryFilter] = useState<string>('All');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [locationFilter, setLocationFilter] = useState<string>('');
  const [remoteFilter, setRemoteFilter] = useState<string>('All');
  const [educationFilter, setEducationFilter] = useState<string>('All');
  const [experienceFilter, setExperienceFilter] = useState<string>('All');
  const [eligibilityQuery, setEligibilityQuery] = useState<string>('');
  const [deadlineWindow, setDeadlineWindow] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('closing_soon');
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const countries = useMemo(
    () => Array.from(new Set(opportunities.map((o) => o.country))).sort(),
    [opportunities]
  );
  const regions = useMemo(
    () => Array.from(new Set(opportunities.map((o) => o.region))).sort(),
    [opportunities]
  );

  const isForYouSelected = activeCategory === 'For You';

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (disciplineFilter !== 'All') count += 1;
    if (countryFilter !== 'All') count += 1;
    if (regionFilter !== 'All') count += 1;
    if (locationFilter.trim()) count += 1;
    if (remoteFilter !== 'All') count += 1;
    if (educationFilter !== 'All') count += 1;
    if (experienceFilter !== 'All') count += 1;
    if (eligibilityQuery.trim()) count += 1;
    if (deadlineWindow !== 'All') count += 1;
    return count;
  }, [
    disciplineFilter,
    countryFilter,
    regionFilter,
    locationFilter,
    remoteFilter,
    educationFilter,
    experienceFilter,
    eligibilityQuery,
    deadlineWindow,
  ]);

  const filteredOpportunities = useMemo(() => {
    const now = new Date();
    const q = searchQuery.trim().toLowerCase();
    const eligQ = eligibilityQuery.trim().toLowerCase();
    const locQ = locationFilter.trim().toLowerCase();

    const list = opportunities.filter((opp) => {
      if (!isOpportunityActive(opp, now)) return false;

      if (activeCategory !== 'All' && activeCategory !== 'For You') {
        if (opp.category !== activeCategory) return false;
      }

      if (isForYouSelected && profile) {
        const userDisciplines = profile.creativeDNA?.disciplines || [];
        const userSkills = profile.skills || [];
        const hasOverlap =
          opp.disciplines.some((d) => userDisciplines.includes(d)) ||
          opp.skills.some((s) => userSkills.some((us) => us.toLowerCase() === s.toLowerCase()));
        if (!hasOverlap && opp.country !== profile.country && opp.remoteMode !== 'Remote') {
          return false;
        }
      }

      if (disciplineFilter !== 'All' && !opp.disciplines.includes(disciplineFilter)) {
        return false;
      }
      if (countryFilter !== 'All' && opp.country !== countryFilter) return false;
      if (regionFilter !== 'All' && opp.region !== regionFilter) return false;
      if (locQ && !opp.location.toLowerCase().includes(locQ)) return false;
      if (remoteFilter !== 'All' && opp.remoteMode !== remoteFilter) return false;
      if (educationFilter !== 'All' && opp.educationLevel !== educationFilter) return false;
      if (experienceFilter !== 'All' && opp.experienceLevel !== experienceFilter) return false;

      if (eligQ) {
        const eligText = [...opp.eligibility, ...opp.qualifications, opp.experienceRequirements]
          .join(' ')
          .toLowerCase();
        if (!eligText.includes(eligQ)) return false;
      }

      if (deadlineWindow !== 'All') {
        const days = getDaysRemaining(opp.deadline, opp.deadlineTimezone, now);
        if (days === null) return false;
        if (deadlineWindow === '14' && days > 14) return false;
        if (deadlineWindow === '30' && days > 30) return false;
      }

      if (q) {
        const searchable = [
          opp.title,
          opp.organisation,
          opp.description,
          opp.category,
          ...opp.skills,
          ...opp.disciplines,
        ]
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a: Opportunity, b: Opportunity) => {
      if (sortBy === 'closing_soon') {
        return a.deadline.localeCompare(b.deadline);
      }
      if (sortBy === 'recently_verified') {
        return b.lastCheckedAt.localeCompare(a.lastCheckedAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
    return sorted;
  }, [
    opportunities,
    activeCategory,
    isForYouSelected,
    profile,
    disciplineFilter,
    countryFilter,
    regionFilter,
    locationFilter,
    remoteFilter,
    educationFilter,
    experienceFilter,
    eligibilityQuery,
    deadlineWindow,
    searchQuery,
    sortBy,
  ]);

  const resetFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
    setDisciplineFilter('All');
    setCountryFilter('All');
    setRegionFilter('All');
    setLocationFilter('');
    setRemoteFilter('All');
    setEducationFilter('All');
    setExperienceFilter('All');
    setEligibilityQuery('');
    setDeadlineWindow('All');
    setSearchParams({});
  };

  const categoryTabs = ['All', 'For You', ...OPPORTUNITY_CATEGORIES];

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14 space-y-5 sm:space-y-8">
      {/* Header */}
      <div className="border-b border-[#141414]/15 pb-5 sm:pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 sm:space-y-2">
          <p className="text-xs font-mono text-[#3B5A51]">
            Discovery Universe · Active listings only (Africa/Accra)
          </p>
          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#141414]">
            Find Verified Pathways
          </h1>
          <p className="text-sm sm:text-base text-[#141414]/80 max-w-2xl">
            Browse openly without registering. Check eligibility criteria, deadlines, and official application links.
          </p>
        </div>

        <div className="text-xs font-mono text-[#141414]/70 flex flex-wrap gap-x-3 gap-y-1 lg:block lg:space-y-1">
          <p className="font-semibold text-[#141414]">{filteredOpportunities.length} active opportunities</p>
          <p>Checked {new Date(lastExpiryCheckAt).toLocaleTimeString()}</p>
        </div>
      </div>

      {/* Prominent Mobile-First Search & Controls */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#141414]/55 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search opportunities, organisations, skills..."
            aria-label="Search opportunities"
            className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-base sm:text-sm bg-[#F2EBDD] border border-[#141414]/30 focus:border-[#141414] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort opportunities"
            className="col-span-2 sm:col-span-1 min-h-[44px] px-3 py-2 text-base sm:text-sm bg-[#F2EBDD] border border-[#141414]/25 focus:border-[#141414] focus:outline-none"
          >
            <option value="closing_soon">Sort: Closing soon</option>
            <option value="recently_published">Sort: Recently published</option>
            <option value="recently_verified">Sort: Recently verified</option>
          </select>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold border transition-colors whitespace-nowrap ${
              showFilters || activeFilterCount > 0
                ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                : 'border-[#141414]/25 text-[#141414] hover:border-[#141414]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>
              {showFilters ? 'Hide filters' : activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filters'}
            </span>
          </button>

          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium border border-[#141414]/20 text-[#141414]/85 hover:text-[#141414] hover:border-[#141414] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Horizontally Scrollable Category Filters */}
      <div
        className="-mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-2 overflow-x-auto no-scrollbar snap-x pb-1"
        role="tablist"
        aria-label="Opportunity categories"
      >
        {categoryTabs.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat)}
              className={`snap-start min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414] ${
                active
                  ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                  : 'bg-[#F2EBDD] text-[#141414]/85 border-[#141414]/20 hover:border-[#141414]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Expanded Filter Panel (Bottom-sheet style on mobile, inline on sm+) */}
      {showFilters && (
        <div
          className="fixed inset-0 z-[60] bg-[#141414]/50 sm:static sm:inset-auto sm:z-auto sm:bg-transparent flex items-end sm:block"
          role="dialog"
          aria-label="Filter opportunities"
        >
          <div className="w-full max-h-[85vh] overflow-y-auto sm:max-h-none bg-[#F2EBDD] border-t-2 sm:border border-[#141414] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#141414]/15 sm:hidden">
              <h2 className="font-display text-lg font-bold">Filter Opportunities</h2>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#141414]/25"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">Creative Discipline</span>
                <select
                  value={disciplineFilter}
                  onChange={(e) => setDisciplineFilter(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                >
                  <option value="All">All disciplines</option>
                  {CREATIVE_DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">Country</span>
                <select
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                >
                  <option value="All">All countries</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">Region</span>
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                >
                  <option value="All">All regions</option>
                  {regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">City / Location</span>
                <input
                  type="text"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  placeholder="e.g. Accra, Kumasi, Tamale"
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                />
              </label>

              <label className="space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">Format (Remote / In-person)</span>
                <select
                  value={remoteFilter}
                  onChange={(e) => setRemoteFilter(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                >
                  <option value="All">Any format</option>
                  <option value="In-person">In-person</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">Education Level</span>
                <select
                  value={educationFilter}
                  onChange={(e) => setEducationFilter(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                >
                  <option value="All">Any education level</option>
                  <option value="Open / No formal degree required">Open / No formal degree required</option>
                  <option value="Secondary / Senior High">Secondary / Senior High</option>
                  <option value="Undergraduate / Tertiary">Undergraduate / Tertiary</option>
                  <option value="Graduate / Postgraduate">Graduate / Postgraduate</option>
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">Experience Level</span>
                <select
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                >
                  <option value="All">Any experience level</option>
                  <option value="Entry / Emerging">Entry / Emerging</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced / Established">Advanced / Established</option>
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">Application Deadline</span>
                <select
                  value={deadlineWindow}
                  onChange={(e) => setDeadlineWindow(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                >
                  <option value="All">All open deadlines</option>
                  <option value="14">Closing within 14 days</option>
                  <option value="30">Closing within 30 days</option>
                </select>
              </label>

              <label className="sm:col-span-2 lg:col-span-4 space-y-1.5 text-xs font-mono">
                <span className="block text-[#141414]/75">Eligibility Keyword</span>
                <input
                  type="text"
                  value={eligibilityQuery}
                  onChange={(e) => setEligibilityQuery(e.target.value)}
                  placeholder="e.g. ECOWAS, portfolio, laptop, aged 18, no degree..."
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-sans bg-[#F2EBDD] border border-[#141414]/25"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 sm:hidden">
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[46px] text-sm font-semibold border border-[#141414]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="min-h-[46px] text-sm font-bold bg-[#141414] text-[#D0FF24]"
              >
                Show {filteredOpportunities.length} Results
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional Creative DNA notice for For You tab */}
      {isForYouSelected && !profile && (
        <div className="border border-[#6548F5]/40 bg-[#6548F5]/5 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display font-bold text-base text-[#141414]">
              Personalise &ldquo;For You&rdquo; with your Creative DNA
            </p>
            <p className="text-sm text-[#141414]/80">
              Right now you are seeing all active listings. Complete your optional Creative DNA to tailor this feed.
            </p>
          </div>
          <Link
            to="/creative-dna"
            className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-bold bg-[#141414] text-[#D0FF24] whitespace-nowrap shrink-0"
          >
            Build Creative DNA
          </Link>
        </div>
      )}

      {/* Results Grid */}
      {opportunitiesLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 border border-[#141414]/15 p-6 animate-pulse bg-[#141414]/5" />
          ))}
        </div>
      ) : filteredOpportunities.length === 0 ? (
        <div className="border border-[#141414]/20 p-8 sm:p-12 text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#141414]">
            No active opportunities match these filters
          </h2>
          <p className="text-sm text-[#141414]/80 max-w-md mx-auto">
            Expired opportunities are automatically hidden from active discovery. Reset your filters or explore the
            Playground prompts while new verified opportunities are added.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-5 py-2.5 text-sm font-semibold bg-[#141414] text-[#D0FF24]"
            >
              Reset all filters
            </button>
            <Link
              to="/playground"
              className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold border border-[#141414] text-[#141414]"
            >
              Visit Playground
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredOpportunities.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
      )}
    </div>
  );
}
