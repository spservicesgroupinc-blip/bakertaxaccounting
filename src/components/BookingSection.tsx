import { BUSINESS } from '../config/business';
import { BookedBlock, ConfirmedAppointment } from '../utils/scheduling';
import { AppointmentScheduler } from './AppointmentScheduler';

interface BookingSectionProps {
  selectedServiceId?: string;
  bookedBlocks: BookedBlock[];
  onBookingConfirmed: (appointment: ConfirmedAppointment, block: BookedBlock) => void;
}

export function BookingSection({
  selectedServiceId,
  bookedBlocks,
  onBookingConfirmed,
}: BookingSectionProps) {
  return (
    <section id="book" className="bg-white py-16 md:py-24 border-y border-[#E2E8F0]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8">
        <div className="max-w-[640px] mb-8 md:mb-10">
          <p className="text-[13px] font-semibold text-[#1B3B6F]">
            Online Scheduling
          </p>
          <h2 className="mt-2 font-[var(--font-display)] text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.15] text-[#0F172A]">
            Book an appointment directly with {BUSINESS.owner}.
          </h2>
          <p className="mt-3 text-[16px] leading-[1.6] text-[#334155]">
            Pick an in-person visit or phone consultation at a daytime or evening slot that fits your routine. You will receive an instant reference code and calendar invite.
          </p>
        </div>

        <AppointmentScheduler
          idPrefix="inline-scheduler"
          initialServiceId={selectedServiceId}
          bookedBlocks={bookedBlocks}
          onBookingConfirmed={onBookingConfirmed}
        />
      </div>
    </section>
  );
}
