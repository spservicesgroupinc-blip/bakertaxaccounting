import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { BUSINESS } from '../config/business';
import { BrandMark } from './BrandMark';

interface SiteHeaderProps {
  onOpenBooking: (serviceId?: string) => void;
  isDrawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

const NAV_LINKS = [
  { label: 'Services', href: '#services' },
  { label: 'Schedule', href: '#book' },
  { label: 'Contact', href: '#contact' },
  { label: 'Location', href: '#location' },
] as const;

export function SiteHeader({
  onOpenBooking,
  isDrawerOpen,
  onDrawerOpenChange,
}: SiteHeaderProps) {
  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDrawerOpenChange(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDrawerOpen, onDrawerOpenChange]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#0B0F15]/95 backdrop-blur-md border-b border-white/10 pt-[env(safe-area-inset-top)]">
        {/* Desktop-only slim top utility strip (36px) */}
        <div className="hidden lg:block bg-[#141921] border-b border-white/8">
          <div className="mx-auto flex h-9 max-w-[1280px] items-center justify-between px-6 xl:px-8 text-[13px] text-slate-300">
            <div className="flex items-center gap-4 min-w-0">
              <a
                href="#location"
                className="text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {BUSINESS.addressShort}
              </a>
              <span className="h-3 w-px bg-white/15 shrink-0" aria-hidden="true" />
              <span className="text-slate-400 whitespace-nowrap shrink-0">
                {BUSINESS.hoursSummary}
              </span>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              <a
                href={BUSINESS.phoneSecondaryHref}
                className="text-slate-300 hover:text-white transition-colors tabular-nums whitespace-nowrap shrink-0"
              >
                Alt: {BUSINESS.phoneSecondary}
              </a>
              <a
                href={BUSINESS.phonePrimaryHref}
                className="inline-flex items-center rounded-[7px] bg-[#D4A853] px-3 py-1 text-xs font-semibold text-[#0B0F15] hover:bg-[#E0B866] active:scale-[0.98] transition-all tabular-nums whitespace-nowrap shrink-0"
              >
                Call {BUSINESS.phonePrimary}
              </a>
            </div>
          </div>
        </div>

        {/* Main Navigation Bar: 56px on mobile, 72px on desktop */}
        <div className="mx-auto flex h-14 md:h-[72px] max-w-[1280px] items-center justify-between gap-2 sm:gap-4 lg:gap-8 px-3 sm:px-5 lg:px-6 xl:px-8">
          {/* Zone 1: Bespoke Monogram + full single-line Wordmark (never truncated on tablet/desktop) */}
          <a
            href="#top"
            className="inline-flex min-h-[44px] items-center gap-2 sm:gap-3 text-white shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] rounded-lg py-1"
          >
            <BrandMark variant="dark" className="h-7 w-7 sm:h-9 sm:w-9 md:h-10 md:w-10 shrink-0" />
            <span className="font-[var(--font-display)] text-[13.5px] sm:text-[16px] lg:text-[18px] font-bold tracking-[-0.025em] text-white whitespace-nowrap">
              {BUSINESS.shortName}
            </span>
          </a>

          {/* Zone 2: Desktop 4 single-line text links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 lg:gap-8"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative py-2 text-[14px] lg:text-[15px] font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-1 after:left-0 after:h-[2px] after:w-0 after:bg-[#D4A853] after:transition-all after:duration-200 hover:after:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] rounded"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Primary Book Now Action (+ Mobile Hamburger) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#D4A853] px-3 sm:px-5 text-[13px] sm:text-[14px] lg:text-[15px] font-semibold text-[#0B0F15] hover:bg-[#E0B866] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F15]"
            >
              Book Now
            </button>

            <button
              type="button"
              onClick={() => onDrawerOpenChange(true)}
              aria-label="Open navigation menu"
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-nav-drawer"
              className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/15 bg-white/5 text-white hover:bg-white/10 active:scale-[0.96] transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Navigation Drawer with spring physics */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-0 z-50 md:hidden"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => onDrawerOpenChange(false)}
              className="fixed inset-0 bg-[#0B0F15]/60 backdrop-blur-[2px]"
            />

            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              className="fixed inset-y-0 right-0 flex w-[84vw] max-w-[340px] flex-col bg-[#0B0F15] text-white border-l border-white/10 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
            >
              <div className="flex h-14 items-center justify-between px-5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <BrandMark variant="dark" className="h-8 w-8" />
                  <span className="font-[var(--font-display)] text-[15px] font-bold text-white whitespace-nowrap">
                    {BUSINESS.shortName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDrawerOpenChange(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-slate-300 hover:bg-white/10 hover:text-white active:scale-[0.96] transition-all cursor-pointer"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>

              <nav aria-label="Mobile menu links" className="flex-1 overflow-y-auto px-4 py-5">
                <ul className="space-y-1">
                  {NAV_LINKS.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        onClick={() => onDrawerOpenChange(false)}
                        className="flex min-h-[48px] items-center rounded-[10px] px-3 text-[17px] font-medium text-slate-200 hover:bg-white/8 hover:text-white transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-6 border-t border-white/10 space-y-3 px-1">
                  <p className="text-xs font-medium text-slate-400">Direct Lines</p>
                  <a
                    href={BUSINESS.phonePrimaryHref}
                    className="flex min-h-[48px] items-center justify-between rounded-[10px] border border-white/12 bg-white/5 px-4 text-[15px] font-medium text-white hover:bg-white/10 transition-colors tabular-nums"
                  >
                    <span>{BUSINESS.phonePrimary}</span>
                    <span className="text-xs text-[#D4A853]">Primary</span>
                  </a>
                  <a
                    href={BUSINESS.phoneSecondaryHref}
                    className="flex min-h-[48px] items-center justify-between rounded-[10px] border border-white/12 bg-white/5 px-4 text-[15px] font-medium text-white hover:bg-white/10 transition-colors tabular-nums"
                  >
                    <span>{BUSINESS.phoneSecondary}</span>
                    <span className="text-xs text-slate-400">Secondary</span>
                  </a>
                  <p className="pt-2 text-xs text-slate-400 leading-relaxed">
                    {BUSINESS.hoursSummary}
                    <br />
                    {BUSINESS.appointmentsNote}
                  </p>
                </div>
              </nav>

              <div className="p-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    onDrawerOpenChange(false);
                    onOpenBooking();
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-[10px] bg-[#D4A853] px-5 text-[16px] font-semibold text-[#0B0F15] hover:bg-[#E0B866] active:scale-[0.98] transition-all cursor-pointer"
                >
                  Book an Appointment
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
