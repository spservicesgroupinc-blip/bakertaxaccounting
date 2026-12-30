import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { BUSINESS } from '../config/business';
import { LegalDocType } from './SiteFooter';

interface LegalSheetProps {
  activeDoc: LegalDocType | null;
  onClose: () => void;
}

export function LegalSheet({ activeDoc, onClose }: LegalSheetProps) {
  useEffect(() => {
    if (!activeDoc) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeDoc, onClose]);

  const title = activeDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Use';

  return (
    <AnimatePresence>
      {activeDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-sheet-title"
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B0F15]/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="relative z-10 flex w-full max-w-[640px] max-h-[88dvh] flex-col rounded-t-3xl md:rounded-[16px] bg-white border border-[#E2E8F0] overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-[#CBD5E1]" />
            </div>

            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 sm:px-6 py-4 shrink-0">
              <h2
                id="legal-sheet-title"
                className="font-[var(--font-display)] text-[19px] font-bold text-[#0F172A]"
              >
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 text-[15px] leading-[1.65] text-[#334155] space-y-4">
              {activeDoc === 'privacy' ? (
                <>
                  <p>
                    <strong>{BUSINESS.name}</strong> respects your privacy. Information you submit through our online scheduling or callback request forms (such as your name, phone number, email address, and appointment preference) is used solely to coordinate tax preparation, bookkeeping, and accounting services with {BUSINESS.owner}.
                  </p>
                  <p>
                    <strong>Sensitive Tax Information:</strong> Please do not enter Social Security numbers, bank account numbers, or attach confidential tax documents through general website contact forms. Secure document-handling instructions are provided directly during your scheduled consultation.
                  </p>
                  <p>
                    <strong>Browser Storage:</strong> This website uses local browser storage solely to prevent duplicate slot bookings on your device and to let you review or clear your own recent callback requests.
                  </p>
                  <p>
                    <strong>Google Maps Features:</strong> Our location section integrates Google Maps Platform features. Use of Google Maps is subject to the{' '}
                    <a
                      href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B3B6F] underline font-medium"
                    >
                      Google Privacy Policy
                    </a>{' '}
                    and{' '}
                    <a
                      href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B3B6F] underline font-medium"
                    >
                      Google Maps End User Additional Terms of Service
                    </a>
                    .
                  </p>
                  <p>
                    To ask about your records or request removal of submitted contact details, call{' '}
                    <a href={BUSINESS.phonePrimaryHref} className="font-semibold text-[#0F172A] tabular-nums">
                      {BUSINESS.phonePrimary}
                    </a>{' '}
                    or email{' '}
                    <a href={BUSINESS.emailHref} className="font-semibold text-[#0F172A]">
                      {BUSINESS.email}
                    </a>
                    .
                  </p>
                </>
              ) : (
                <>
                  <p>
                    This website is provided by <strong>{BUSINESS.name}</strong> for general informational purposes and appointment scheduling convenience. Submitting an appointment request or inquiry through this site does not by itself establish a formal client engagement or represent tax, legal, or accounting advice.
                  </p>
                  <p>
                    <strong>Appointments:</strong> Office consultations and phone sessions operate by appointment during available daytime and evening hours. If you need to reschedule or cancel, please call{' '}
                    <a href={BUSINESS.phonePrimaryHref} className="font-semibold text-[#0F172A] tabular-nums">
                      {BUSINESS.phonePrimary}
                    </a>{' '}
                    with as much notice as possible.
                  </p>
                  <p>
                    <strong>Third-Party Map Services:</strong> Interactive maps on this website are powered by Google Maps Platform and are governed by the{' '}
                    <a
                      href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B3B6F] underline font-medium"
                    >
                      Google Maps/Google Earth Additional Terms of Service
                    </a>
                    .
                  </p>
                </>
              )}
            </div>

            <div className="border-t border-[#E2E8F0] px-5 sm:px-6 py-3.5 bg-[#F8FAFC] flex justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#1B3B6F] px-5 text-[14px] font-semibold text-white hover:bg-[#142D56] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
