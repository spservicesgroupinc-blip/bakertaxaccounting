import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Loader2 } from 'lucide-react';
import { BUSINESS, SCHEDULER_SERVICES } from '../config/business';
import {
  ContactInquiryInput,
  SavedInquiry,
  VisitMode,
  clearVisitorInquiries,
  formatUSPhone,
  generateReferenceCode,
  getServiceById,
  loadSavedInquiries,
  saveVisitorInquiry,
  submitToAppsScript,
  validateContactInquiry,
} from '../utils/scheduling';

const TIME_WINDOWS = [
  'Morning (9:00 AM – 12:00 PM)',
  'Afternoon (12:00 PM – 5:00 PM)',
  'Evening (5:00 PM – 7:00 PM)',
  'Flexible / Any Time',
];

const INITIAL_FORM: ContactInquiryInput = {
  visitMode: 'phone',
  serviceId: SCHEDULER_SERVICES[0].id,
  name: '',
  phone: '',
  email: '',
  preferredDate: '',
  timeWindow: TIME_WINDOWS[3],
  notes: '',
};

export function ContactSection() {
  const [form, setForm] = useState<ContactInquiryInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shakeTick, setShakeTick] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<SavedInquiry | null>(null);
  const [history, setHistory] = useState<SavedInquiry[]>([]);

  useEffect(() => {
    setHistory(loadSavedInquiries());
  }, []);

  const updateField = <K extends keyof ContactInquiryInput>(
    field: K,
    value: ContactInquiryInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formattedPhone = formatUSPhone(form.phone);
    const nextForm = { ...form, phone: formattedPhone };
    setForm(nextForm);

    const validation = validateContactInquiry(nextForm);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setShakeTick((t) => t + 1);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const svc = getServiceById(nextForm.serviceId);
    const inquiryId = generateReferenceCode();
    const record: SavedInquiry = {
      ...nextForm,
      name: nextForm.name.trim(),
      email: nextForm.email.trim(),
      notes: nextForm.notes.trim(),
      id: inquiryId,
      serviceName: svc.name,
      submittedAtISO: new Date().toISOString(),
    };

    await submitToAppsScript({
      type: 'inquiry',
      ...record,
    });

    const updatedHistory = saveVisitorInquiry(record);
    setHistory(updatedHistory);
    setSubmittedRecord(record);
    setSubmitting(false);
  };

  const handleReset = () => {
    setSubmittedRecord(null);
    setForm(INITIAL_FORM);
    setErrors({});
  };

  const handleClearHistory = () => {
    clearVisitorInquiries();
    setHistory([]);
  };

  return (
    <section id="contact" className="bg-[#F8FAFC] py-16 md:py-24">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column (5 cols): Heading, Desktop-only Direct Call Box, Saved Request History */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-[13px] font-semibold text-[#1B3B6F]">
                Questions or Callback Request
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.15] text-[#0F172A]">
                Send a message to {BUSINESS.owner}.
              </h2>
              <p className="mt-3 text-[16px] leading-[1.6] text-[#334155]">
                Not sure which service fits your situation, or prefer a quick callback before picking an appointment? Leave your details and preferred time window.
              </p>
            </div>

            {/* Desktop-only Direct Call Box (hidden on mobile to prevent stacking duplicate phone boxes) */}
            <div className="hidden lg:block rounded-[12px] border border-[#E2E8F0] bg-white p-6">
              <p className="text-[13px] font-semibold text-[#0F172A] mb-3">
                Prefer to call directly?
              </p>
              <div className="divide-y divide-[#E2E8F0] text-[14px]">
                <a
                  href={BUSINESS.phonePrimaryHref}
                  className="flex items-center justify-between py-2.5 group"
                >
                  <span className="text-[#64748B]">Primary Line</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums group-hover:text-[#1B3B6F]">
                    {BUSINESS.phonePrimary}
                  </span>
                </a>
                <a
                  href={BUSINESS.phoneSecondaryHref}
                  className="flex items-center justify-between py-2.5 group"
                >
                  <span className="text-[#64748B]">Additional Line</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums group-hover:text-[#1B3B6F]">
                    {BUSINESS.phoneSecondary}
                  </span>
                </a>
                <a
                  href={BUSINESS.emailHref}
                  className="flex items-center justify-between py-2.5 group gap-3"
                >
                  <span className="text-[#64748B] shrink-0">Email</span>
                  <span className="font-semibold text-[#0F172A] truncate group-hover:text-[#1B3B6F]">
                    {BUSINESS.email}
                  </span>
                </a>
              </div>
              <p className="mt-3 text-[12px] text-[#64748B]">
                {BUSINESS.hoursSummary}
              </p>
            </div>

            {/* Saved Visitor Request History (localStorage) */}
            {history.length > 0 && (
              <div
                data-testid="visitor-inquiry-history"
                className="rounded-[12px] border border-[#E2E8F0] bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                  <h3 className="font-[var(--font-display)] text-[15px] font-bold text-[#0F172A]">
                    Your Recent Requests ({history.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="inline-flex min-h-[36px] items-center rounded-[8px] px-2.5 text-[13px] font-medium text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#DC2626] transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                <ul className="divide-y divide-[#E2E8F0]">
                  {history.map((item) => (
                    <li key={item.id} className="py-3 text-[13px]">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-[#0F172A] truncate">
                          {item.serviceName}
                        </span>
                        <span className="font-semibold text-[#1B3B6F] tabular-nums shrink-0">
                          {item.id}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#64748B]">
                        {item.visitMode === 'in-person' ? 'In-Person Visit' : 'Phone Callback'}, {item.timeWindow}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column (7 cols): Validated Contact / Callback Form */}
          <div className="lg:col-span-7 min-w-0">
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 sm:p-7 lg:p-8">
              {submittedRecord ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 310, damping: 28 }}
                  className="space-y-6"
                >
                  <div className="flex items-start gap-3.5">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D] shrink-0">
                      <Check className="h-5 w-5" strokeWidth={2.5} />
                    </span>
                    <div>
                      <h3 className="font-[var(--font-display)] text-[21px] font-bold text-[#0F172A]">
                        Request Received
                      </h3>
                      <p className="mt-1 text-[14px] text-[#334155]">
                        Thank you, {submittedRecord.name}. {BUSINESS.owner} will follow up during your preferred window.
                      </p>
                    </div>
                  </div>

                  {/* Receipt-Rule Summary */}
                  <dl className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0] text-[14px]">
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#64748B]">Reference</dt>
                      <dd className="font-bold text-[#1B3B6F] tabular-nums text-right">
                        {submittedRecord.id}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#64748B]">Request Type</dt>
                      <dd className="font-semibold text-[#0F172A] text-right">
                        {submittedRecord.visitMode === 'in-person'
                          ? 'In-Person Visit'
                          : 'Phone Callback'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#64748B]">Service</dt>
                      <dd className="font-semibold text-[#0F172A] text-right">
                        {submittedRecord.serviceName}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#64748B]">Phone</dt>
                      <dd className="font-semibold text-[#0F172A] tabular-nums text-right">
                        {submittedRecord.phone}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-[#64748B]">Preferred Window</dt>
                      <dd className="font-semibold text-[#0F172A] text-right">
                        {submittedRecord.preferredDate
                          ? `${submittedRecord.preferredDate}, ${submittedRecord.timeWindow}`
                          : submittedRecord.timeWindow}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-5 text-[15px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  key={`contact-shake-${shakeTick}`}
                  className={`space-y-5 ${
                    Object.keys(errors).length > 0 ? 'animate-gentle-shake' : ''
                  }`}
                >
                  {/* Segmented Toggle: In-Person Visit | Phone Callback */}
                  <div>
                    <span className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
                      How would you like to connect?
                    </span>
                    <div
                      role="group"
                      aria-label="Contact preference"
                      className="grid grid-cols-2 gap-1.5 rounded-[10px] bg-[#F1F5F9] p-1"
                    >
                      {(
                        [
                          { value: 'in-person', label: 'In-Person Visit' },
                          { value: 'phone', label: 'Phone Callback' },
                        ] as const
                      ).map((opt) => {
                        const active = form.visitMode === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateField('visitMode', opt.value as VisitMode)}
                            aria-pressed={active}
                            className={`flex min-h-[44px] items-center justify-center rounded-[8px] px-3 text-[14px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-white text-[#1B3B6F] shadow-xs'
                                : 'text-[#475569] hover:text-[#0F172A]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Service Selection */}
                  <div>
                    <label
                      htmlFor="contact-service"
                      className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                    >
                      Service Needed
                    </label>
                    <select
                      id="contact-service"
                      value={form.serviceId}
                      onChange={(e) => updateField('serviceId', e.target.value)}
                      className="w-full min-h-[46px] rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[16px] text-[#0F172A] focus:border-[#1B3B6F] focus:outline-none focus:ring-2 focus:ring-[#1B3B6F]/20 transition-colors"
                    >
                      {SCHEDULER_SERVICES.map((svc) => (
                        <option key={svc.id} value={svc.id}>
                          {svc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Name & Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                      >
                        Full Name <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        autoComplete="name"
                        required
                        value={form.name}
                        onChange={(e) => updateField('name', e.target.value)}
                        placeholder="David Collins"
                        className={`w-full min-h-[46px] rounded-[10px] border px-3.5 py-2.5 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 transition-colors ${
                          errors.name
                            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                            : 'border-[#CBD5E1] focus:border-[#1B3B6F] focus:ring-[#1B3B6F]/20'
                        }`}
                      />
                      {errors.name && (
                        <p role="alert" className="mt-1 text-[13px] text-[#DC2626]">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                      >
                        Phone Number <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        value={form.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                        onBlur={() => updateField('phone', formatUSPhone(form.phone))}
                        placeholder="(260) 555-0148"
                        className={`w-full min-h-[46px] rounded-[10px] border px-3.5 py-2.5 text-[16px] text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 transition-colors ${
                          errors.phone
                            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                            : 'border-[#CBD5E1] focus:border-[#1B3B6F] focus:ring-[#1B3B6F]/20'
                        }`}
                      />
                      {errors.phone && (
                        <p role="alert" className="mt-1 text-[13px] text-[#DC2626]">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Email, Preferred Date, Time Window */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-1">
                      <label
                        htmlFor="contact-email"
                        className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                      >
                        Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="you@example.com"
                        className={`w-full min-h-[46px] rounded-[10px] border px-3.5 py-2.5 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 transition-colors ${
                          errors.email
                            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                            : 'border-[#CBD5E1] focus:border-[#1B3B6F] focus:ring-[#1B3B6F]/20'
                        }`}
                      />
                      {errors.email && (
                        <p role="alert" className="mt-1 text-[13px] text-[#DC2626]">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-1 min-w-0">
                      <label
                        htmlFor="contact-date"
                        className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                      >
                        Preferred Date
                      </label>
                      <input
                        id="contact-date"
                        type="date"
                        value={form.preferredDate}
                        onChange={(e) => updateField('preferredDate', e.target.value)}
                        className="w-full min-w-0 max-w-full min-h-[46px] rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[16px] text-[#0F172A] tabular-nums focus:border-[#1B3B6F] focus:outline-none focus:ring-2 focus:ring-[#1B3B6F]/20 transition-colors"
                      />
                    </div>

                    <div className="sm:col-span-1 min-w-0">
                      <label
                        htmlFor="contact-window"
                        className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                      >
                        Time Window
                      </label>
                      <select
                        id="contact-window"
                        value={form.timeWindow}
                        onChange={(e) => updateField('timeWindow', e.target.value)}
                        className="w-full min-w-0 max-w-full min-h-[46px] rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 pr-8 py-2.5 text-[16px] text-[#0F172A] truncate focus:border-[#1B3B6F] focus:outline-none focus:ring-2 focus:ring-[#1B3B6F]/20 transition-colors"
                      >
                        {TIME_WINDOWS.map((win) => (
                          <option key={win} value={win}>
                            {win}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label
                      htmlFor="contact-notes"
                      className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                    >
                      How can Julia help?
                    </label>
                    <textarea
                      id="contact-notes"
                      rows={3}
                      value={form.notes}
                      onChange={(e) => updateField('notes', e.target.value)}
                      placeholder="Share a brief overview of your tax return, bookkeeping, or accounting questions."
                      className={`w-full rounded-[10px] border px-3.5 py-2.5 text-[16px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 transition-colors ${
                        errors.notes
                          ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                          : 'border-[#CBD5E1] focus:border-[#1B3B6F] focus:ring-[#1B3B6F]/20'
                      }`}
                    />
                    {errors.notes ? (
                      <p role="alert" className="mt-1 text-[13px] text-[#DC2626]">
                        {errors.notes}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-[12px] text-[#64748B]">
                        For your security, do not attach or type Social Security numbers, bank accounts, or sensitive tax records in this form.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#1B3B6F] px-6 text-[15px] font-semibold text-white hover:bg-[#142D56] active:scale-[0.98] disabled:opacity-70 transition-all cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Sending Request…</span>
                      </>
                    ) : (
                      <span>Send Request</span>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
