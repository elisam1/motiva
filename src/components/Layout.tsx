import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bookmark, Compass, Layers, Menu, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotiva } from '../context/MotivaContext';

const DESKTOP_NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Discover', to: '/discover' },
  { label: 'Playground', to: '/playground' },
  { label: 'Creative Intelligence', to: '/intelligence' },
  { label: 'My Space', to: '/my-space' },
];

const MOBILE_BOTTOM_TABS = [
  { label: 'Discover', to: '/discover', icon: Compass },
  { label: 'Playground', to: '/playground', icon: Layers },
  { label: 'My Space', to: '/my-space', icon: Bookmark },
  { label: 'Profile', to: '/creative-dna', icon: User },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { mode, profile } = useMotiva();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname.startsWith(to));

  return (
    <div className="min-h-screen flex flex-col bg-[#F2EBDD] text-[#141414] motiva-grain">
      {/* Top Bar: static on mobile to respect 15% fixed-surface cap alongside bottom nav, sticky on lg+ desktop */}
      <header className="relative lg:sticky lg:top-0 z-40 bg-[#F2EBDD]/95 backdrop-blur-sm border-b border-[#141414]/15">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#141414] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141414]"
          >
            MOTIVA
          </Link>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#141414]/75"
          >
            {DESKTOP_NAV_LINKS.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141414] ${
                    active
                      ? 'text-[#141414] border-[#141414] font-semibold'
                      : 'border-transparent hover:text-[#141414] hover:border-[#141414]/35'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Desktop Primary Action + Mobile Secondary Drawer Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/creative-dna"
              className="hidden lg:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide bg-[#141414] text-[#D0FF24] hover:bg-[#262626] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414]"
            >
              {profile ? 'Edit Creative DNA' : 'Creative DNA'}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] border border-[#141414]/20 text-[#141414] hover:bg-[#141414]/5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Secondary Menu Drawer (for Intelligence, Growth Pathway, Home, Editorial Desk) */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="lg:hidden border-t border-[#141414]/15 bg-[#F2EBDD] px-4 py-3"
            >
              <nav aria-label="Secondary mobile navigation" className="flex flex-col divide-y divide-[#141414]/10">
                {[
                  { label: 'Home', to: '/' },
                  { label: 'Creative Intelligence', to: '/intelligence' },
                  { label: 'Growth Pathway', to: '/growth-map' },
                  { label: 'Creative DNA', to: '/creative-dna' },
                  { label: 'Editorial Desk', to: '/admin' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`min-h-[44px] py-2.5 text-base font-medium flex items-center justify-between ${
                      isActive(item.to) ? 'text-[#141414] font-semibold' : 'text-[#141414]/80'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive(item.to) && <span className="text-xs font-mono text-[#547B70]">Active</span>}
                  </Link>
                ))}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1 pb-20 lg:pb-0">{children}</main>

      <footer className="bg-[#141414] text-[#F2EBDD] border-t border-[#F2EBDD]/10 pb-20 lg:pb-0">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 pb-8 border-b border-[#F2EBDD]/15">
            <div className="md:col-span-5 space-y-3">
              <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-[#F2EBDD]">
                MOTIVA
              </Link>
              <p className="text-sm text-[#F2EBDD]/75 max-w-md leading-relaxed">
                An intelligent creative opportunity ecosystem for the next generation of makers, thinkers and builders.
                Discover. Develop. Activate.
              </p>
              <p className="text-xs text-[#F2EBDD]/55 max-w-md leading-relaxed">
                Politically neutral &amp; source-transparent. MOTIVA does not collect personal application documents,
                certificates, or political affiliation data.
              </p>
            </div>

            <div className="md:col-span-4 space-y-3">
              <p className="text-xs font-mono uppercase tracking-widest text-[#C7A56B]">Explore Platform</p>
              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-[#F2EBDD]/80">
                <Link to="/discover" className="min-h-[44px] flex items-center hover:text-[#D0FF24] transition-colors">
                  Discover
                </Link>
                <Link to="/playground" className="min-h-[44px] flex items-center hover:text-[#D0FF24] transition-colors">
                  Playground
                </Link>
                <Link
                  to="/intelligence"
                  className="min-h-[44px] flex items-center hover:text-[#D0FF24] transition-colors"
                >
                  Intelligence
                </Link>
                <Link
                  to="/creative-dna"
                  className="min-h-[44px] flex items-center hover:text-[#D0FF24] transition-colors"
                >
                  Creative DNA
                </Link>
                <Link to="/my-space" className="min-h-[44px] flex items-center hover:text-[#D0FF24] transition-colors">
                  My Space
                </Link>
                <Link to="/growth-map" className="min-h-[44px] flex items-center hover:text-[#D0FF24] transition-colors">
                  Growth Pathway
                </Link>
              </div>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-mono uppercase tracking-widest text-[#C7A56B]">Trust &amp; Operations</p>
              <div className="space-y-2 text-sm text-[#F2EBDD]/80">
                <div>
                  <Link to="/admin" className="min-h-[44px] inline-flex items-center hover:text-[#D0FF24] transition-colors">
                    Editorial Desk
                  </Link>
                </div>
                <p className="text-xs text-[#F2EBDD]/55 leading-relaxed">
                  Deadlines use Africa/Accra timezone defaults unless an external timezone is specified.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#F2EBDD]/60">
            <span>MOTIVA Creative Opportunity &amp; Intelligence Ecosystem · Ghana &amp; Global</span>
            <span className="font-mono">
              {mode === 'connected'
                ? 'Connected Mode · Synced via Firebase'
                : 'Demo Mode · Saved locally on this browser'}
            </span>
          </div>
        </div>
      </footer>

      {/* Persistent Thumb-Friendly Mobile Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#141414]/95 backdrop-blur-md text-[#F2EBDD] border-t border-[#F2EBDD]/15 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {MOBILE_BOTTOM_TABS.map((tab) => {
            const active = isActive(tab.to);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] px-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#D0FF24] ${
                  active ? 'text-[#D0FF24]' : 'text-[#F2EBDD]/70 hover:text-[#F2EBDD]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-3 right-3 h-0.5 bg-[#D0FF24]"
                  />
                )}
                <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.4 : 1.8} />
                <span className="text-[11px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
