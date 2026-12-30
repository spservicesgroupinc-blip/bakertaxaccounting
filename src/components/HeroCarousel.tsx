import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BUSINESS, HERO_SLIDES } from '../config/business';

interface HeroCarouselProps {
  onOpenBooking: () => void;
  paused?: boolean;
}

export function HeroCarousel({ onOpenBooking, paused = false }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const horizontalLockRef = useRef(false);

  const slideCount = HERO_SLIDES.length;
  const activeSlide = HERO_SLIDES[activeIndex];

  const goToSlide = (nextIdx: number, dir: 1 | -1) => {
    setDirection(dir);
    setActiveIndex(((nextIdx % slideCount) + slideCount) % slideCount);
  };

  const handleNext = () => goToSlide(activeIndex + 1, 1);
  const handlePrev = () => goToSlide(activeIndex - 1, -1);

  // Subtle auto-advance every 9s unless paused or user prefers reduced motion
  useEffect(() => {
    if (paused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [slideCount, paused]);

  // Strict horizontal touch-swipe intent lock so vertical scroll is never hijacked
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    horizontalLockRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const touch = e.touches[0];
    if (!start || !touch) return;
    const dx = Math.abs(touch.clientX - start.x);
    const dy = Math.abs(touch.clientY - start.y);
    if (!horizontalLockRef.current && dx > 18 && dx > dy * 1.4) {
      horizontalLockRef.current = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const touch = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = Math.abs(touch.clientY - start.y);
    if (horizontalLockRef.current && Math.abs(dx) > 40 && Math.abs(dx) > dy * 1.2) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
    horizontalLockRef.current = false;
  };

  return (
    <section
      id="top"
      aria-label="Baker Bookkeeping and Tax overview"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative w-full overflow-hidden bg-[#0B0F15] h-[82svh] sm:h-[86svh] max-h-[880px] min-h-[560px] flex items-end md:items-center"
    >
      {/* Crossfading Full-Bleed Editorial Photography */}
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={activeSlide.id}
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 bg-gradient-to-br from-[#162338] via-[#0E1522] to-[#0B0F15]"
        >
          {!failedImages[activeSlide.id] && (
            <img
              src={activeSlide.image}
              alt={activeSlide.imageAlt}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedImages((prev) => ({ ...prev, [activeSlide.id]: true }))
              }
              className="absolute inset-0 h-full w-full object-cover object-left md:object-center"
            />
          )}

          {/* Measured directional dark scrim: bottom-anchored on mobile, right-anchored on desktop */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B0F15]/95 via-[#0B0F15]/74 to-[#0B0F15]/25 md:bg-gradient-to-r md:from-[#0B0F15]/10 md:via-[#0B0F15]/65 md:to-[#0B0F15]/95"
          />
        </motion.div>
      </AnimatePresence>

      {/* Editorial Foreground Typography */}
      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 sm:px-6 xl:px-8 pb-16 pt-20 md:py-16">
        <div className="md:ml-auto md:max-w-[540px] lg:max-w-[580px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, x: direction * 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -20 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Quiet editorial kicker */}
              <p className="mb-4 sm:mb-5 text-[14px] font-medium text-[#D4A853] tracking-[0.01em]">
                {activeSlide.kicker}
              </p>

              {/* Bold 2-line display headline with ONE muted-gold accent word */}
              <h1 className="font-[var(--font-display)] text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-white">
                <span className="block">{activeSlide.headlineLine1}</span>
                <span className="block">
                  {activeSlide.headlineLine2Prefix}
                  <span className="text-[#D4A853]">{activeSlide.headlineAccentWord}</span>
                  {activeSlide.headlineLine2Suffix || ''}
                </span>
              </h1>

              {/* Plain-English 2-sentence local pitch */}
              <p className="mt-5 text-[16px] sm:text-[17px] leading-[1.6] text-slate-200/95 max-w-[50ch]">
                {activeSlide.pitch}
              </p>

              {/* Primary Book Now CTA + Secondary Tap-to-Call CTA */}
              <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] bg-[#D4A853] px-6 text-[15px] sm:text-[16px] font-semibold text-[#0B0F15] hover:bg-[#E0B866] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F15]"
                >
                  Book Now
                </button>

                <a
                  href={BUSINESS.phonePrimaryHref}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] border border-white/25 bg-[#0B0F15]/45 backdrop-blur-sm px-6 text-[15px] sm:text-[16px] font-medium text-white hover:bg-white/12 active:scale-[0.97] transition-all tabular-nums whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                >
                  Call {BUSINESS.phonePrimary}
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Desktop Prev / Next Arrows */}
      <div className="hidden md:flex absolute inset-x-0 bottom-7 z-20 mx-auto max-w-[1280px] items-center justify-between px-6 xl:px-8 pointer-events-none">
        <div className="flex items-center gap-2.5 pointer-events-auto" role="tablist" aria-label="Hero slides">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`View slide ${idx + 1}: ${slide.headlineLine1}`}
                onClick={() => goToSlide(idx, idx > activeIndex ? 1 : -1)}
                className="group flex min-h-[44px] items-center py-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] rounded"
              >
                <span
                  className={`block h-[3px] rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-12 bg-[#D4A853]'
                      : 'w-7 bg-white/30 group-hover:bg-white/55'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/20 bg-[#0B0F15]/55 text-white hover:bg-white/15 active:scale-[0.96] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next slide"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/20 bg-[#0B0F15]/55 text-white hover:bg-white/15 active:scale-[0.96] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Mobile bottom progress indicators */}
      <div className="md:hidden absolute inset-x-0 bottom-3 z-20 flex items-center justify-center gap-2">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show slide ${idx + 1}`}
              onClick={() => goToSlide(idx, idx > activeIndex ? 1 : -1)}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer"
            >
              <span
                className={`block h-[3px] rounded-full transition-all duration-300 ${
                  isActive ? 'w-10 bg-[#D4A853]' : 'w-6 bg-white/35'
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
