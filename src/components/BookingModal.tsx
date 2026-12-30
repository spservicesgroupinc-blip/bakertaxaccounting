import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { BUSINESS } from '../config/business';
import { BookedBlock, ConfirmedAppointment } from '../utils/scheduling';
import { AppointmentScheduler } from './AppointmentScheduler';

interface BookingModalProps {
  isOpen: boolean;
  initialServiceId?: string;
  bookedBlocks: BookedBlock[];
  onClose: () => void;
  onBookingConfirmed: (appointment: ConfirmedAppointment, block: BookedBlock) => void;
}

export function BookingModal({
  isOpen,
  initialServiceId,
  bookedBlocks,
  onClose,
  onBookingConfirmed,
}: BookingModalProps) {
  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-6"
        >
          {/* Context-preserving backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B0F15]/60 backdrop-blur-[2px]"
          />

          {/* Mobile Bottom Sheet (rounded-t-3xl, max-h-[92dvh]) -> Desktop Centered Modal */}
          <motion.div
            initial={{ opacity: 0, y: 56 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="relative z-10 flex w-full max-w-[820px] max-h-[92dvh] md:max-h-[88dvh] flex-col rounded-t-3xl md:rounded-[16px] bg-white border border-[#E2E8F0] overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            {/* Mobile Drag Handle */}
            <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-[#CBD5E1]" />
            </div>

            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 sm:px-6 py-4 shrink-0">
              <div>
                <h2
                  id="booking-modal-title"
                  className="font-[var(--font-display)] text-[19px] sm:text-[21px] font-bold text-[#0F172A]"
                >
                  Schedule an Appointment
                </h2>
                <p className="text-[13px] text-[#64748B]">
                  Day and evening appointments with {BUSINESS.owner}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close booking dialog"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] active:scale-[0.96] transition-all cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Scrollable Scheduler Content */}
            <div className="flex-1 overflow-y-auto bg-white">
              <AppointmentScheduler
                idPrefix="modal-scheduler"
                initialServiceId={initialServiceId}
                bookedBlocks={bookedBlocks}
                onBookingConfirmed={onBookingConfirmed}
                compact
                frameless
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
