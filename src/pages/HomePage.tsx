import React from 'react';
import { ArrowRight, ArrowUpRight, Compass, Cpu, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { AfroGeometricMotif } from '../components/AfroGeometricMotif';
import { OpportunityCard } from '../components/OpportunityCard';
import { SafeImage } from '../components/SafeImage';
import { useMotiva } from '../context/MotivaContext';
import { SEED_CHALLENGES } from '../data/seedData';

const DISCIPLINE_LINKS = [
  { name: 'Graphic design', note: 'Brand systems, print, visual identity' },
  { name: 'Filmmaking', note: 'Documentary, short film, directing' },
  { name: 'Photography', note: 'Editorial, documentary, portraiture' },
  { name: 'Music', note: 'Production, sound design, archival' },
  { name: 'Software development', note: 'Creative web, tools, civic tech' },
  { name: 'Writing', note: 'Essays, fiction, cultural criticism' },
  { name: 'Journalism', note: 'Audio, visual, investigative reporting' },
  { name: 'Illustration', note: 'Editorial, character, sequential art' },
  { name: 'Animation', note: 'Motion systems, 2D/3D storytelling' },
  { name: 'Video editing', note: 'Post-production, colour, pacing' },
  { name: 'Entrepreneurship', note: 'Independent studios, creative ventures' },
  { name: 'Research', note: 'Urban futures, material & cultural inquiry' },
];

export function HomePage() {
  const { opportunities, profile } = useMotiva();
  const featuredOpportunities = opportunities.slice(0, 3);
  const previewPrompts = SEED_CHALLENGES.filter((c) => c.type === 'MOTIVA_PROMPT').slice(0, 3);

  return (
    <div>
      {/* 1. IMMERSIVE EDITORIAL HERO */}
      <section className="relative overflow-hidden border-b border-[#141414]/15">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-7 sm:gap-8">
              <div className="space-y-4 sm:space-y-6">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[#141414]/75">
                  <span>Ghana &amp; Global Creative Ecosystem</span>
                  <span aria-hidden="true">/</span>
                  <span>Discover · Develop · Activate</span>
                </div>

                <motion.h1
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-[2.125rem] sm:text-5xl lg:text-[4rem] font-extrabold tracking-tight leading-[1.02] text-[#141414] [text-wrap:balance]"
                >
                  YOUR TALENT.{' '}
                  <span className="inline-block bg-[#D0FF24] px-2 py-0.5 text-[#141414]">
                    YOUR NEXT MOVE.
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="text-base sm:text-lg text-[#141414]/85 max-w-xl leading-relaxed"
                >
                  Find opportunities that move your ideas forward. Discover creative challenges, explore new
                  pathways and use intelligence built around your ambitions.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1"
                >
                  <Link
                    to="/discover"
                    className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold tracking-wide bg-[#141414] text-[#D0FF24] hover:bg-[#262626] transition-colors whitespace-nowrap"
                  >
                    <span>EXPLORE OPPORTUNITIES</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                  <Link
                    to="/creative-dna"
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold tracking-wide border border-[#141414] text-[#141414] hover:bg-[#141414]/5 transition-colors whitespace-nowrap"
                  >
                    <span>{profile ? 'VIEW YOUR CREATIVE DNA' : 'DISCOVER YOUR CREATIVE DNA'}</span>
                  </Link>
                </motion.div>
              </div>

              {/* Editorial operational bar */}
              <div className="pt-5 border-t border-[#141414]/15 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 text-sm">
                <div>
                  <p className="font-mono text-xs text-[#141414]/65">01 / Public Access</p>
                  <p className="mt-1 font-medium text-[#141414]">
                    Browse and open official application links with zero registration barrier.
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#141414]/65">02 / Source Transparency</p>
                  <p className="mt-1 font-medium text-[#141414]">
                    Every listing separates official source, eligibility, and verification date.
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#141414]/65">03 / Africa/Accra Expiry</p>
                  <p className="mt-1 font-medium text-[#141414]">
                    Closed deadlines drop automatically from active discovery views.
                  </p>
                </div>
              </div>
            </div>

            {/* Layered Afrofuturist Editorial Composition */}
            <div className="lg:col-span-5 relative flex flex-col">
              <div className="relative flex-1 min-h-[300px] sm:min-h-[380px] lg:min-h-[520px] border border-[#141414] bg-[#141414] overflow-hidden">
                <SafeImage
                  src="/src/assets/images/hero_afrofuturist_editorial_1795779661360.jpg"
                  alt="Ghanaian creative director in an architectural concrete and travertine studio beside a geometric stone form illuminated by electric lime sunlight"
                  loading="eager"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#141414]/90 via-[#141414]/25 to-transparent pointer-events-none"
                />
                <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 flex items-end justify-between gap-4 text-[#F2EBDD]">
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-[#D0FF24]">Accra · Kumasi · Takoradi · Global</p>
                    <p className="font-display text-base sm:text-lg font-bold leading-snug">
                      Built for designers, filmmakers, writers, musicians &amp; builders.
                    </p>
                  </div>
                  <AfroGeometricMotif className="w-16 h-16 shrink-0 hidden sm:block" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED OPPORTUNITIES */}
      <section className="py-12 sm:py-16 lg:py-24 border-b border-[#141414]/15">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#3B5A51]">01 · Active Catalogue</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#141414]">
                Featured Active Opportunities
              </h2>
              <p className="text-sm sm:text-base text-[#141414]/80 max-w-2xl">
                Curated internships, scholarships, trainings, grants, and fellowships. Demonstration items are
                explicitly labelled alongside verification dates.
              </p>
            </div>
            <Link
              to="/discover"
              className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-[#141414] border-b border-[#141414] pb-1 hover:text-[#5038D4] hover:border-[#5038D4] transition-colors whitespace-nowrap self-start md:self-auto"
            >
              <span>Browse all active ({opportunities.length})</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {featuredOpportunities.map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} />
            ))}
          </div>
        </div>
      </section>

      {/* 3. CREATIVE DISCIPLINES */}
      <section className="py-12 sm:py-16 lg:py-24 bg-[#141414] text-[#F2EBDD] motiva-halftone-light border-b border-[#F2EBDD]/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#D0FF24]">02 · Multidisciplinary Scope</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                Creative Disciplines
              </h2>
            </div>
            <p className="text-sm text-[#F2EBDD]/75 max-w-md">
              Select a craft to filter the Discovery Universe immediately—no account required.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#F2EBDD]/15 border border-[#F2EBDD]/15">
            {DISCIPLINE_LINKS.map((item) => (
              <Link
                key={item.name}
                to={`/discover?discipline=${encodeURIComponent(item.name)}`}
                className="group bg-[#141414] hover:bg-[#1E1E1E] p-5 sm:p-6 min-h-[92px] flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-[#F2EBDD] group-hover:text-[#D0FF24] transition-colors">
                    {item.name}
                  </h3>
                  <ArrowUpRight className="w-4 h-4 text-[#F2EBDD]/45 group-hover:text-[#D0FF24] transition-colors shrink-0" />
                </div>
                <p className="text-xs text-[#F2EBDD]/70 leading-relaxed">{item.note}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. MOTIVA INTELLIGENCE PREVIEW */}
      <section className="py-12 sm:py-16 lg:py-24 border-b border-[#141414]/15">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-2">
              <p className="text-xs font-mono text-[#5038D4]">03 · MOTIVA Intelligence</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#141414] [text-wrap:balance]">
                Intelligence Grounded in Real Listings and Your Practice
              </h2>
            </div>
            <div className="lg:col-span-5 flex lg:justify-end">
              <Link
                to="/intelligence"
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#6548F5] text-[#F2EBDD] hover:bg-[#5338D8] transition-colors whitespace-nowrap"
              >
                <Cpu className="w-4 h-4 shrink-0" />
                <span>Open Creative Intelligence</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            <div className="border border-[#141414]/15 p-5 sm:p-7 space-y-2.5 bg-[#F2EBDD]">
              <p className="text-xs font-mono text-[#5038D4]">A · Opportunity Matchmaker</p>
              <h3 className="font-display text-xl font-bold">Relevance Distinguished From Eligibility</h3>
              <p className="text-sm text-[#141414]/80 leading-relaxed">
                Evaluates your Creative DNA solely against real published opportunities—highlighting matched criteria,
                unknown gaps, and concrete next steps without fake percentages.
              </p>
            </div>
            <div className="border border-[#141414]/15 p-5 sm:p-7 space-y-2.5 bg-[#F2EBDD]">
              <p className="text-xs font-mono text-[#3B5A51]">B · Opportunity Decoder</p>
              <h3 className="font-display text-xl font-bold">Plain-Language Requirement Breakdown</h3>
              <p className="text-sm text-[#141414]/80 leading-relaxed">
                Translates dense briefs into what is offered, who qualifies, what is missing from the listing, and what
                to verify before applying.
              </p>
            </div>
            <div className="border border-[#141414]/15 p-5 sm:p-7 space-y-2.5 bg-[#F2EBDD]">
              <p className="text-xs font-mono text-[#B43318]">C · Creative Coach</p>
              <h3 className="font-display text-xl font-bold">Structured Concept &amp; Project Thinking</h3>
              <p className="text-sm text-[#141414]/80 leading-relaxed">
                Develop film, design, music, writing, or innovation concepts with streaming guidance structured into
                direction, audience, format, and project steps.
              </p>
            </div>
            <div className="border border-[#141414]/15 p-5 sm:p-7 space-y-2.5 bg-[#F2EBDD]">
              <p className="text-xs font-mono text-[#141414]/75">D · Application Preparation</p>
              <h3 className="font-display text-xl font-bold">Truthful Drafting &amp; Checklist Prep</h3>
              <p className="text-sm text-[#141414]/80 leading-relaxed">
                Structures bios, motivation outlines, and interview prep strictly from your supplied experience—never
                inventing credentials or collecting personal documents.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE PLAYGROUND */}
      <section className="py-12 sm:py-16 lg:py-24 border-b border-[#141414]/15 motiva-halftone">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-[#F2EBDD] p-5 sm:p-6 border border-[#141414]/15">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#B43318]">04 · Practice &amp; Open Calls</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#141414]">
                The Playground
              </h2>
              <p className="text-sm text-[#141414]/80 max-w-xl">
                Separates official external creative competitions from MOTIVA-created practice prompts so emerging
                makers can build real portfolio artefacts anytime.
              </p>
            </div>
            <Link
              to="/playground"
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#141414] text-[#F2EBDD] hover:bg-[#262626] transition-colors whitespace-nowrap"
            >
              <span>Enter Playground</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {previewPrompts.map((challenge) => (
              <Link
                key={challenge.id}
                to="/playground"
                className="group bg-[#F2EBDD] border border-[#141414]/15 hover:border-[#141414] transition-colors flex flex-col overflow-hidden"
              >
                <div className="aspect-[4/3] overflow-hidden border-b border-[#141414]/15">
                  <SafeImage
                    src={challenge.artworkUrl}
                    alt={challenge.title}
                    loading="lazy"
                    className="w-full h-full object-cover md:group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 sm:p-6 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <p className="text-xs font-mono text-[#B43318]">MOTIVA Practice Prompt · {challenge.duration}</p>
                    <h3 className="font-display text-xl font-bold text-[#141414]">{challenge.title}</h3>
                    <p className="text-sm text-[#141414]/80 leading-relaxed">{challenge.description}</p>
                  </div>
                  <p className="pt-3 text-xs font-mono text-[#141414]/65">{challenge.discipline}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. INTRODUCING CREATIVE DNA + 7. DISCOVER / DEVELOP / ACTIVATE */}
      <section className="py-12 sm:py-16 lg:py-24 bg-[#141414] text-[#F2EBDD] border-b border-[#F2EBDD]/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-mono text-[#D0FF24]">05 · Optional Personalisation</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight [text-wrap:balance]">
                Shape Your Creative DNA—Only When You Want To
              </h2>
              <p className="text-base text-[#F2EBDD]/85 leading-relaxed">
                Tell MOTIVA what you make, how you approach problems, what stage you are in, and where you can
                participate. Gemini synthesises a concise, editable Creative DNA card that powers personalized
                opportunity checks and your Growth Pathway.
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
                <Link
                  to="/creative-dna"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold bg-[#D0FF24] text-[#141414] hover:bg-[#c3ef20] transition-colors"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{profile ? 'Open My Creative DNA' : 'Start Creative DNA (5 Stages)'}</span>
                </Link>
                <Link
                  to="/growth-map"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold border border-[#F2EBDD]/30 text-[#F2EBDD] hover:border-[#F2EBDD] transition-colors"
                >
                  <span>Explore Growth Pathway</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="border border-[#F2EBDD]/15 p-5 sm:p-6 space-y-2.5">
                <span className="font-mono text-2xl font-bold text-[#D0FF24]">01</span>
                <h3 className="font-display text-xl font-bold">Discover</h3>
                <p className="text-sm text-[#F2EBDD]/80 leading-relaxed">
                  Filter verified active opportunities across Ghana, Africa, and remote programmes.
                </p>
              </div>
              <div className="border border-[#F2EBDD]/15 p-5 sm:p-6 space-y-2.5">
                <span className="font-mono text-2xl font-bold text-[#C7A56B]">02</span>
                <h3 className="font-display text-xl font-bold">Develop</h3>
                <p className="text-sm text-[#F2EBDD]/80 leading-relaxed">
                  Practise through Playground prompts, Creative Coach dialogues, and skill pathways.
                </p>
              </div>
              <div className="border border-[#F2EBDD]/15 p-5 sm:p-6 space-y-2.5">
                <span className="font-mono text-2xl font-bold text-[#FF6848]">03</span>
                <h3 className="font-display text-xl font-bold">Activate</h3>
                <p className="text-sm text-[#F2EBDD]/80 leading-relaxed">
                  Verify your fit with eligibility checklists and apply directly on the official source page.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. TRUST AND VERIFICATION SECTION */}
      <section className="py-12 sm:py-16 lg:py-20">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="border border-[#141414]/20 p-6 sm:p-8 lg:p-12 bg-[#F2EBDD] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-[#3B5A51]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Editorial Trust &amp; Neutrality Standard</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141414] [text-wrap:balance]">
                Built Around Verification, Not Hype
              </h2>
              <p className="text-sm text-[#141414]/80 leading-relaxed">
                Every opportunity follows a four-stage reliability cycle—Find, Check the Fit, Take Action, and Keep It
                Reliable—while maintaining strict political neutrality and document privacy.
              </p>
              <Link
                to="/admin"
                className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#141414] underline underline-offset-4 hover:text-[#5038D4]"
              >
                <span>Open Editorial Desk</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-display font-bold text-base">
                  <Compass className="w-4 h-4 text-[#3B5A51] shrink-0" />
                  <span>Separate Source &amp; Application URLs</span>
                </div>
                <p className="text-sm text-[#141414]/80 leading-relaxed">
                  Listings display both the official informational source and the official application link, never
                  substituting invented links.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-display font-bold text-base">
                  <Layers className="w-4 h-4 text-[#3B5A51] shrink-0" />
                  <span>Zero Personal Document Collection</span>
                </div>
                <p className="text-sm text-[#141414]/80 leading-relaxed">
                  MOTIVA never collects CVs, ID cards, certificates, or political affiliation data. You always apply
                  directly with the host organiser.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-display font-bold text-base">
                  <ShieldCheck className="w-4 h-4 text-[#3B5A51] shrink-0" />
                  <span>Human-Verified Editorial Records</span>
                </div>
                <p className="text-sm text-[#141414]/80 leading-relaxed">
                  AI may assist editors in structuring raw notes, but only a human editor can mark a listing Verified and
                  publish it.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-display font-bold text-base">
                  <ArrowRight className="w-4 h-4 text-[#3B5A51] shrink-0" />
                  <span>Clear Demonstration Labelling</span>
                </div>
                <p className="text-sm text-[#141414]/80 leading-relaxed">
                  Seeded demonstration listings and MOTIVA practice prompts are transparently marked so they are never
                  confused with third-party endorsements.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
