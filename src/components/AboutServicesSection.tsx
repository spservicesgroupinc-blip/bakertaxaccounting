import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BUSINESS, EDITORIAL_SERVICES } from '../config/business';

interface AboutServicesSectionProps {
  onSelectServiceForBooking: (serviceId: string) => void;
}

export function AboutServicesSection({
  onSelectServiceForBooking,
}: AboutServicesSectionProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const scrollToService = (index: number) => {
    const clamped = Math.max(0, Math.min(EDITORIAL_SERVICES.length - 1, index));
    setActiveSlide(clamped);
    const track = trackRef.current;
    if (!track) return;
    const card = track.children[clamped] as HTMLElement | undefined;
    if (card) {
      track.scrollTo({
        left: card.offsetLeft - 16,
        behavior: 'smooth',
      });
    }
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const children = Array.from(track.children) as HTMLElement[];
    if (!children.length) return;
    let closestIdx = 0;
    let smallestDist = Infinity;
    const currentLeft = track.scrollLeft + 16;
    children.forEach((child, idx) => {
      const dist = Math.abs(child.offsetLeft - currentLeft);
      if (dist < smallestDist) {
        smallestDist = dist;
        closestIdx = idx;
      }
    });
    if (closestIdx !== activeSlide) {
      setActiveSlide(closestIdx);
    }
  };

  return (
    <section id="services" className="bg-[#F8FAFC] py-16 md:py-24">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column (5 cols): About Julia Baker & Receipt-Rule Office Info */}
          <div className="lg:col-span-5">
            <p className="text-[13px] font-semibold text-[#1B3B6F] tracking-[0.01em]">
              About {BUSINESS.owner}, {BUSINESS.ownerTitle}
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.15] text-[#0F172A]">
              Direct, steady accounting from someone you know by name.
            </h2>
            <p className="mt-4 text-[16px] leading-[1.65] text-[#334155]">
              At {BUSINESS.name}, you work directly with {BUSINESS.owner}—never a rotating call center. With over 25 years of hands-on experience serving individuals, families, and small-to-medium businesses, every return and ledger gets careful personal attention.
            </p>
            <p className="mt-3.5 text-[16px] leading-[1.65] text-[#334155]">
              Whether you need a straightforward personal return e-filed or dependable monthly bookkeeping for your company, day and evening appointments make it easy to meet on your schedule.
            </p>

            {/* Tablet / Desktop Receipt-Rule Office Info Card (hidden on mobile to prevent duplicate clutter) */}
            <div className="hidden md:block mt-8 rounded-[12px] border border-[#E2E8F0] bg-white px-6 py-5">
              <p className="text-[13px] font-semibold text-[#0F172A] mb-3">
                Practice Details
              </p>
              <dl className="divide-y divide-[#E2E8F0] text-[14px]">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#64748B]">Accountant</dt>
                  <dd className="font-semibold text-[#0F172A] text-right">{BUSINESS.owner}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#64748B]">Phone Hours</dt>
                  <dd className="font-semibold text-[#0F172A] text-right tabular-nums">
                    Mon–Fri, 8:00 AM – 5:00 PM ET
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#64748B]">Appointments</dt>
                  <dd className="font-semibold text-[#0F172A] text-right">
                    Day &amp; Evening (By Appt)
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#64748B]">Email</dt>
                  <dd className="font-semibold text-[#0F172A] text-right break-all">
                    <a
                      href={BUSINESS.emailHref}
                      className="hover:text-[#1B3B6F] underline-offset-2 hover:underline"
                    >
                      {BUSINESS.email}
                    </a>
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right Column (7 cols): Services List (Desktop) / Bidirectional Swipe Track (Mobile) */}
          <div className="lg:col-span-7">
            <div className="mb-4 md:mb-5">
              <h3 className="font-[var(--font-display)] text-[20px] sm:text-[22px] font-bold text-[#0F172A]">
                Core Services
              </h3>
              <p className="mt-1 text-[14px] text-[#64748B]">
                Choose a service to jump straight into scheduling an appointment.
              </p>
            </div>

            {/* Desktop Single Bordered White Container with Hairline-Divided Rows */}
            <div className="hidden md:block rounded-[12px] border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
              {EDITORIAL_SERVICES.map((service) => (
                <div
                  key={service.id}
                  className="p-6 lg:p-7 flex flex-col sm:flex-row sm:items-start justify-between gap-6 transition-colors hover:bg-[#F8FAFC]/70"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h4 className="font-[var(--font-display)] text-[19px] font-bold text-[#0F172A]">
                        {service.name}
                      </h4>
                      <span className="text-[13px] text-[#64748B] tabular-nums">
                        {service.durationMinutes} min session
                      </span>
                    </div>
                    <p className="mt-2 text-[15px] leading-[1.6] text-[#334155]">
                      {service.detailDescription}
                    </p>
                    <p className="mt-2.5 text-[13px] text-[#64748B]">
                      Includes: {service.highlights.join(', ').toLowerCase()}.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectServiceForBooking(service.id)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-semibold text-[#0F172A] hover:border-[#1B3B6F] hover:text-[#1B3B6F] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0 self-start"
                  >
                    Schedule
                  </button>
                </div>
              ))}
            </div>

            {/* Mobile Bidirectional Horizontal Snap-Swipe Carousel (84% width so 16% of next card peeks) */}
            <div className="md:hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13px] font-semibold text-[#334155] tabular-nums">
                  {activeSlide + 1} of {EDITORIAL_SERVICES.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollToService(activeSlide - 1)}
                    disabled={activeSlide === 0}
                    aria-label="Previous service"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white text-[#0F172A] disabled:opacity-35 active:scale-[0.96] transition-all cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToService(activeSlide + 1)}
                    disabled={activeSlide === EDITORIAL_SERVICES.length - 1}
                    aria-label="Next service"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white text-[#0F172A] disabled:opacity-35 active:scale-[0.96] transition-all cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
              </div>

              <div
                ref={trackRef}
                onScroll={handleTrackScroll}
                className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 no-scrollbar"
              >
                {EDITORIAL_SERVICES.map((service) => (
                  <article
                    key={service.id}
                    className="w-[84%] shrink-0 snap-start rounded-[12px] border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[12px] font-medium text-[#64748B] tabular-nums">
                        {service.durationMinutes} min session
                      </span>
                      <h4 className="mt-1.5 font-[var(--font-display)] text-[19px] font-bold text-[#0F172A]">
                        {service.name}
                      </h4>
                      <p className="mt-2.5 text-[15px] leading-[1.55] text-[#334155]">
                        {service.detailDescription}
                      </p>
                      <p className="mt-3 text-[13px] text-[#64748B]">
                        Includes: {service.highlights.join(', ').toLowerCase()}.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectServiceForBooking(service.id)}
                      className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-[#1B3B6F] px-4 text-[15px] font-semibold text-white hover:bg-[#142D56] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      Book {service.name.split(' ')[0]}
                    </button>
                  </article>
                ))}
              </div>

              {/* Interactive progress dots */}
              <div className="mt-3 flex items-center justify-center gap-1" role="tablist" aria-label="Services">
                {EDITORIAL_SERVICES.map((service, idx) => {
                  const isActive = idx === activeSlide;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`View ${service.name}`}
                      onClick={() => scrollToService(idx)}
                      className="flex h-11 w-11 items-center justify-center cursor-pointer"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all duration-300 ${
                          isActive ? 'w-6 bg-[#1B3B6F]' : 'w-2 bg-[#CBD5E1]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
