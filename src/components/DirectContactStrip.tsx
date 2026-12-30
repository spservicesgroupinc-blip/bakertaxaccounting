import { BUSINESS } from '../config/business';

export function DirectContactStrip() {
  return (
    <section
      id="appointments"
      aria-label="Direct contact information"
      className="bg-white border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8">
        {/* Desktop 3-column hairline-divided bar */}
        <div className="hidden md:grid md:grid-cols-3 md:divide-x md:divide-[#E2E8F0]">
          <a
            href={BUSINESS.phonePrimaryHref}
            className="group flex items-center justify-between py-5 pr-6 hover:bg-[#F8FAFC] transition-colors"
          >
            <div>
              <p className="text-[12px] font-medium text-[#64748B]">Primary Office Line</p>
              <p className="mt-0.5 font-[var(--font-display)] text-[18px] font-bold text-[#0F172A] tabular-nums group-hover:text-[#1B3B6F] transition-colors">
                {BUSINESS.phonePrimary}
              </p>
            </div>
            <span className="text-[13px] font-semibold text-[#1B3B6F] group-hover:underline underline-offset-4 shrink-0">
              Call
            </span>
          </a>

          <a
            href={BUSINESS.phoneSecondaryHref}
            className="group flex items-center justify-between py-5 px-6 hover:bg-[#F8FAFC] transition-colors"
          >
            <div>
              <p className="text-[12px] font-medium text-[#64748B]">Additional Direct Line</p>
              <p className="mt-0.5 font-[var(--font-display)] text-[18px] font-bold text-[#0F172A] tabular-nums group-hover:text-[#1B3B6F] transition-colors">
                {BUSINESS.phoneSecondary}
              </p>
            </div>
            <span className="text-[13px] font-semibold text-[#475569] group-hover:text-[#1B3B6F] group-hover:underline underline-offset-4 shrink-0">
              Call
            </span>
          </a>

          <a
            href="#location"
            className="group flex items-center justify-between py-5 pl-6 hover:bg-[#F8FAFC] transition-colors"
          >
            <div className="min-w-0 pr-3">
              <p className="text-[12px] font-medium text-[#64748B]">Service Area &amp; Office</p>
              <p className="mt-0.5 font-[var(--font-display)] text-[16px] font-bold text-[#0F172A] truncate group-hover:text-[#1B3B6F] transition-colors">
                {BUSINESS.addressShort}
              </p>
            </div>
            <span className="text-[13px] font-semibold text-[#1B3B6F] group-hover:underline underline-offset-4 shrink-0">
              View Map
            </span>
          </a>
        </div>

        {/* Mobile compact 2-column tap-to-call buttons + 1-row address jump */}
        <div className="md:hidden py-3.5 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={BUSINESS.phonePrimaryHref}
              className="flex min-h-[48px] flex-col justify-center rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 active:scale-[0.98] transition-all"
            >
              <span className="text-[11px] font-medium text-[#64748B]">Primary Line</span>
              <span className="mt-0.5 text-[14px] font-bold text-[#0F172A] tabular-nums">
                {BUSINESS.phonePrimary}
              </span>
            </a>

            <a
              href={BUSINESS.phoneSecondaryHref}
              className="flex min-h-[48px] flex-col justify-center rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 active:scale-[0.98] transition-all"
            >
              <span className="text-[11px] font-medium text-[#64748B]">Second Line</span>
              <span className="mt-0.5 text-[14px] font-bold text-[#0F172A] tabular-nums">
                {BUSINESS.phoneSecondary}
              </span>
            </a>
          </div>

          <a
            href="#location"
            className="flex min-h-[44px] items-center justify-between rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-2 active:bg-[#F8FAFC] transition-colors"
          >
            <span className="text-[14px] font-medium text-[#0F172A] truncate">
              {BUSINESS.addressShort}
            </span>
            <span className="text-[13px] font-semibold text-[#1B3B6F] pl-2 shrink-0">
              View Map
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
