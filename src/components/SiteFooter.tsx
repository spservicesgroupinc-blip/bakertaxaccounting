import { BUSINESS } from '../config/business';
import { BrandMark } from './BrandMark';

export type LegalDocType = 'privacy' | 'terms';

interface SiteFooterProps {
  onOpenBooking: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

const FOOTER_LINKS = [
  { label: 'Services', href: '#services' },
  { label: 'Schedule', href: '#book' },
  { label: 'Contact', href: '#contact' },
  { label: 'Location', href: '#location' },
] as const;

export function SiteFooter({ onOpenBooking, onOpenLegal }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0B0F15] text-slate-300 border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand & Summary */}
          <div className="md:col-span-5 space-y-4">
            <a
              href="#top"
              className="inline-flex min-h-[44px] items-center gap-3 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] rounded-lg"
            >
              <BrandMark variant="dark" className="h-10 w-10" />
              <span className="font-[var(--font-display)] text-[18px] font-bold tracking-[-0.02em] whitespace-nowrap">
                {BUSINESS.shortName}
              </span>
            </a>
            <p className="text-[14px] leading-[1.6] text-slate-400 max-w-[40ch]">
              Personal and business tax preparation, electronic tax filing, bookkeeping, and accounting with {BUSINESS.owner}. Day and evening appointments available.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenBooking}
                className="inline-flex min-h-[46px] items-center justify-center rounded-[10px] bg-[#D4A853] px-5 text-[14px] font-semibold text-[#0B0F15] hover:bg-[#E0B866] active:scale-[0.97] transition-all cursor-pointer"
              >
                Book Now
              </button>
            </div>
          </div>

          {/* Navigation (2-col mobile grid, single col on desktop) */}
          <div className="md:col-span-3">
            <h3 className="font-[var(--font-display)] text-[14px] font-semibold text-white mb-3">
              Navigation
            </h3>
            <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-1">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-[44px] md:min-h-[36px] items-center text-[14px] text-slate-300 hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Contact Details */}
          <div className="md:col-span-4">
            <h3 className="font-[var(--font-display)] text-[14px] font-semibold text-white mb-3">
              Direct Contact
            </h3>
            <ul className="space-y-1.5 text-[14px]">
              <li>
                <a
                  href={BUSINESS.phonePrimaryHref}
                  className="inline-flex min-h-[44px] md:min-h-[34px] items-center gap-3 text-slate-200 hover:text-white tabular-nums transition-colors"
                >
                  <span className="text-xs text-slate-500 w-16 shrink-0">Primary</span>
                  <span>{BUSINESS.phonePrimary}</span>
                </a>
              </li>
              <li>
                <a
                  href={BUSINESS.phoneSecondaryHref}
                  className="inline-flex min-h-[44px] md:min-h-[34px] items-center gap-3 text-slate-300 hover:text-white tabular-nums transition-colors"
                >
                  <span className="text-xs text-slate-500 w-16 shrink-0">Alternate</span>
                  <span>{BUSINESS.phoneSecondary}</span>
                </a>
              </li>
              <li>
                <a
                  href={BUSINESS.emailHref}
                  className="inline-flex min-h-[44px] md:min-h-[34px] items-center gap-3 text-slate-300 hover:text-white break-all transition-colors"
                >
                  <span className="text-xs text-slate-500 w-16 shrink-0">Email</span>
                  <span>{BUSINESS.email}</span>
                </a>
              </li>
              <li className="pt-2 text-slate-400 space-y-0.5">
                <p>{BUSINESS.addressStreet}</p>
                <p>{BUSINESS.addressCityState}</p>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Legal Triggers */}
        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-slate-400">
          <p className="tabular-nums">
            © {year} {BUSINESS.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[36px] items-center justify-center sm:justify-start text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Terms
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
