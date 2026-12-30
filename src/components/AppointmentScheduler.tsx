import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { BOOKING_URL, BUSINESS, SCHEDULER_SERVICES } from '../config/business';
import {
  BookedBlock,
  ConfirmedAppointment,
  VisitMode,
  buildMonthGrid,
  fetchRemoteBusySlots,
  formatReadableDate,
  formatTime12,
  formatUSPhone,
  generateDaySlots,
  generateReferenceCode,
  getInitialSelectableDateISO,
  getServiceById,
  isSafeExternalUrl,
  parseDateISO,
  submitToAppsScript,
  triggerICSDownload,
  validateBookingInfo,
} from '../utils/scheduling';

interface AppointmentSchedulerProps {
  idPrefix: string;
  initialServiceId?: string;
  bookedBlocks: BookedBlock[];
  onBookingConfirmed: (appointment: ConfirmedAppointment, block: BookedBlock) => void;
  compact?: boolean;
  frameless?: boolean;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AppointmentScheduler({
  idPrefix,
  initialServiceId,
  bookedBlocks,
  onBookingConfirmed,
  compact = false,
  frameless = false,
}: AppointmentSchedulerProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [serviceId, setServiceId] = useState<string>(
    initialServiceId || SCHEDULER_SERVICES[0].id
  );
  const [visitMode, setVisitMode] = useState<VisitMode>('in-person');

  const initialDate = useMemo(() => getInitialSelectableDateISO(), []);
  const [selectedDateISO, setSelectedDateISO] = useState<string>(initialDate);

  const initialParsed = useMemo(() => parseDateISO(initialDate), [initialDate]);
  const [viewYear, setViewYear] = useState<number>(initialParsed.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialParsed.getMonth());

  const [selectedTime24, setSelectedTime24] = useState<string>('');
  const [remoteBlocks, setRemoteBlocks] = useState<BookedBlock[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);

  // Step 2 info fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shakeTick, setShakeTick] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Step 3 confirmation
  const [confirmed, setConfirmed] = useState<ConfirmedAppointment | null>(null);

  // Sync external service selection (e.g. clicking "Schedule" on a service row)
  useEffect(() => {
    if (initialServiceId && SCHEDULER_SERVICES.some((s) => s.id === initialServiceId)) {
      setServiceId(initialServiceId);
      setStep(1);
      setSelectedTime24('');
    }
  }, [initialServiceId]);

  // Fetch optional remote busy slots from Google Apps Script when date changes
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingRemote(true);
      const blocks = await fetchRemoteBusySlots(selectedDateISO);
      if (active) {
        setRemoteBlocks(blocks);
        setLoadingRemote(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedDateISO]);

  const activeService = useMemo(() => getServiceById(serviceId), [serviceId]);

  const mergedBlocks = useMemo(
    () => [...bookedBlocks, ...remoteBlocks],
    [bookedBlocks, remoteBlocks]
  );

  const { slots, hiddenPastCount } = useMemo(
    () =>
      generateDaySlots({
        dateISO: selectedDateISO,
        durationMinutes: activeService.durationMinutes,
        bookedBlocks: mergedBlocks,
      }),
    [selectedDateISO, activeService.durationMinutes, mergedBlocks]
  );

  const daySlots = useMemo(() => slots.filter((s) => s.period === 'day'), [slots]);
  const eveningSlots = useMemo(() => slots.filter((s) => s.period === 'evening'), [slots]);

  // Clear selected time if it becomes booked or unavailable after switching service/date
  useEffect(() => {
    if (!selectedTime24) return;
    const match = slots.find((s) => s.time24 === selectedTime24);
    if (!match || match.isBooked) {
      setSelectedTime24('');
    }
  }, [slots, selectedTime24]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const nowDate = new Date();
  const canGoPrevMonth =
    viewYear > nowDate.getFullYear() ||
    (viewYear === nowDate.getFullYear() && viewMonth > nowDate.getMonth());

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleAdvanceToStep2 = () => {
    if (!selectedTime24) {
      setErrors({ slot: 'Please select an available time slot to continue.' });
      setShakeTick((t) => t + 1);
      return;
    }
    setErrors({});
    setStep(2);
  };

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formattedPhone = formatUSPhone(phone);
    setPhone(formattedPhone);

    const validation = validateBookingInfo({
      name,
      phone: formattedPhone,
      email,
      notes,
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setShakeTick((t) => t + 1);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const refCode = generateReferenceCode();
    const createdAtISO = new Date().toISOString();

    const syncedToCalendar = await submitToAppsScript({
      type: 'appointment',
      referenceCode: refCode,
      serviceId: activeService.id,
      serviceName: activeService.name,
      durationMinutes: activeService.durationMinutes,
      visitMode,
      dateISO: selectedDateISO,
      time24: selectedTime24,
      timeLabel: formatTime12(selectedTime24),
      name: name.trim(),
      phone: formattedPhone,
      email: email.trim(),
      notes: notes.trim(),
    });

    const appointment: ConfirmedAppointment = {
      serviceId: activeService.id,
      serviceName: activeService.name,
      durationMinutes: activeService.durationMinutes,
      visitMode,
      dateISO: selectedDateISO,
      time24: selectedTime24,
      name: name.trim(),
      phone: formattedPhone,
      email: email.trim(),
      notes: notes.trim(),
      referenceCode: refCode,
      createdAtISO,
      syncedToCalendar,
    };

    const block: BookedBlock = {
      dateISO: selectedDateISO,
      time24: selectedTime24,
      durationMinutes: activeService.durationMinutes,
      serviceId: activeService.id,
      referenceCode: refCode,
    };

    onBookingConfirmed(appointment, block);
    setConfirmed(appointment);
    setSubmitting(false);
    setStep(3);
  };

  const handleBookAnother = () => {
    setConfirmed(null);
    setSelectedTime24('');
    setNotes('');
    setErrors({});
    setStep(1);
  };

  const safeExternalBooking = isSafeExternalUrl(BOOKING_URL);

  return (
    <div
      className={
        frameless
          ? 'bg-white overflow-hidden'
          : 'rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden'
      }
    >
      {/* 3-Step Hairline Progress Header */}
      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 sm:px-6">
        <ol className="flex items-center justify-between gap-2 sm:grid sm:grid-cols-3" aria-label="Booking progress">
          {[
            { num: 1, label: 'Date & Time' },
            { num: 2, label: 'Your Info' },
            { num: 3, label: 'Confirmed' },
          ].map((item) => {
            const isCurrent = step === item.num;
            const isComplete = step > item.num;
            return (
              <li
                key={item.num}
                className={`relative flex items-center gap-1.5 sm:gap-2 py-3.5 text-[12.5px] sm:text-[14px] font-medium transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'text-[#0F172A] font-semibold'
                    : isComplete
                      ? 'text-[#15803D]'
                      : 'text-[#64748B]'
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                    isCurrent
                      ? 'bg-[#1B3B6F] text-white'
                      : isComplete
                        ? 'bg-[#15803D] text-white'
                        : 'bg-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  {isComplete ? <Check className="h-3 w-3" strokeWidth={2.5} /> : item.num}
                </span>
                <span>{item.label}</span>
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1B3B6F]"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Step Body */}
      <div className={compact ? 'p-3.5 sm:p-5' : 'p-3.5 sm:p-7 lg:p-8'}>
        {step === 1 && (
          <div className={compact ? 'space-y-4' : 'space-y-6'}>
            {/* Service & Format Controls */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-7 min-w-0">
                <label
                  htmlFor={`${idPrefix}-service`}
                  className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                >
                  Select Service
                </label>
                <select
                  id={`${idPrefix}-service`}
                  value={serviceId}
                  onChange={(e) => {
                    setServiceId(e.target.value);
                    setErrors({});
                  }}
                  className="w-full min-w-0 max-w-full min-h-[46px] rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 pr-9 py-2.5 text-[16px] text-[#0F172A] truncate focus:border-[#1B3B6F] focus:outline-none focus:ring-2 focus:ring-[#1B3B6F]/20 transition-colors"
                >
                  {SCHEDULER_SERVICES.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.name} ({svc.durationMinutes} min)
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[13px] text-[#64748B]">
                  {activeService.description}
                </p>
              </div>

              <div className="md:col-span-5">
                <span className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
                  Appointment Format
                </span>
                <div
                  role="group"
                  aria-label="Appointment format"
                  className="grid grid-cols-2 gap-1.5 rounded-[10px] bg-[#F1F5F9] p-1"
                >
                  <button
                    type="button"
                    onClick={() => setVisitMode('in-person')}
                    aria-pressed={visitMode === 'in-person'}
                    className={`flex min-h-[44px] items-center justify-center rounded-[8px] px-3 text-[14px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      visitMode === 'in-person'
                        ? 'bg-white text-[#1B3B6F] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    In-Person
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisitMode('phone')}
                    aria-pressed={visitMode === 'phone'}
                    className={`flex min-h-[44px] items-center justify-center rounded-[8px] px-3 text-[14px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      visitMode === 'phone'
                        ? 'bg-white text-[#1B3B6F] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    Phone Call
                  </button>
                </div>
              </div>
            </div>

            <div
              className={`border-t border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-12 ${
                compact ? 'pt-4 gap-5' : 'pt-6 gap-7'
              }`}
            >
              {/* Custom Mon–Fri Month Calendar */}
              <div className="lg:col-span-6">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-[var(--font-display)] text-[16px] font-bold text-[#0F172A]">
                    {monthLabel}
                  </h4>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      disabled={!canGoPrevMonth}
                      aria-label="Previous month"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      aria-label="Next month"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-0.5 sm:gap-1 text-center mb-1">
                  {WEEKDAY_HEADERS.map((day) => (
                    <span
                      key={day}
                      className="py-1 text-[12px] font-semibold text-[#64748B]"
                    >
                      {day}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-0.5 sm:gap-1" role="grid" aria-label={`Calendar for ${monthLabel}`}>
                  {monthCells.map((cell) => {
                    const isSelected = cell.dateISO === selectedDateISO;
                    return (
                      <button
                        key={cell.dateISO}
                        type="button"
                        disabled={!cell.isSelectable}
                        onClick={() => {
                          setSelectedDateISO(cell.dateISO);
                          setSelectedTime24('');
                          setErrors({});
                        }}
                        aria-label={`${formatReadableDate(cell.dateISO)}${!cell.isSelectable ? ' (unavailable)' : ''}`}
                        aria-pressed={isSelected}
                        className={`relative flex min-h-[44px] w-full items-center justify-center rounded-[10px] text-[14px] font-medium tabular-nums transition-all ${
                          isSelected
                            ? 'bg-[#1B3B6F] text-white font-semibold cursor-pointer'
                            : cell.isSelectable
                              ? 'text-[#0F172A] hover:bg-[#EEF3FA] hover:text-[#1B3B6F] cursor-pointer'
                              : cell.inCurrentMonth
                                ? 'text-[#CBD5E1] cursor-not-allowed'
                                : 'text-[#E2E8F0] cursor-not-allowed'
                        }`}
                      >
                        <span>{cell.dayNumber}</span>
                        {cell.isToday && (
                          <span
                            aria-hidden="true"
                            className={`absolute bottom-1.5 h-1 w-4 rounded-full ${
                              isSelected ? 'bg-[#D4A853]' : 'bg-[#1B3B6F]'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-[12px] text-[#64748B]">
                  Monday–Friday appointments (Eastern Time, {BUSINESS.timezoneAbbr})
                </p>
              </div>

              {/* Time Slot Picker Grid */}
              <div className="lg:col-span-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <h4 className="font-[var(--font-display)] text-[16px] font-bold text-[#0F172A]">
                      {formatReadableDate(selectedDateISO)}
                    </h4>
                    <span className="text-[12px] text-[#64748B] tabular-nums">
                      {loadingRemote ? 'Checking calendar…' : `${slots.filter((s) => !s.isBooked).length} open`}
                    </span>
                  </div>

                  {hiddenPastCount > 0 && (
                    <p className="mb-3 text-[13px] text-[#64748B]">
                      Earlier times today have already passed and are hidden.
                    </p>
                  )}

                  {slots.length === 0 ? (
                    <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-[14px] text-[#334155]">
                      <p className="font-semibold text-[#0F172A]">
                        No remaining slots on this date.
                      </p>
                      <p className="mt-1 text-[#64748B]">
                        Please choose another weekday on the calendar, or call {BUSINESS.phonePrimary}.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {daySlots.length > 0 && (
                        <div>
                          <p className="text-[12px] font-semibold text-[#64748B] mb-2">
                            Daytime Hours
                          </p>
                          <div className="grid grid-cols-3 gap-2">
                            {daySlots.map((slot) => {
                              const isSelected = selectedTime24 === slot.time24;
                              return (
                                <button
                                  key={slot.time24}
                                  type="button"
                                  disabled={slot.isBooked}
                                  onClick={() => {
                                    setSelectedTime24(slot.time24);
                                    setErrors({});
                                  }}
                                  aria-pressed={isSelected}
                                  className={`min-h-[44px] rounded-[10px] border px-2 text-[14px] font-medium tabular-nums transition-all ${
                                    slot.isBooked
                                      ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] line-through cursor-not-allowed'
                                      : isSelected
                                        ? 'border-[#1B3B6F] bg-[#1B3B6F] text-white font-semibold cursor-pointer'
                                        : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#1B3B6F] hover:text-[#1B3B6F] active:scale-[0.97] cursor-pointer'
                                  }`}
                                >
                                  {slot.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {eveningSlots.length > 0 && (
                        <div>
                          <p className="text-[12px] font-semibold text-[#64748B] mb-2">
                            Evening Appointments
                          </p>
                          <div className="grid grid-cols-3 gap-2">
                            {eveningSlots.map((slot) => {
                              const isSelected = selectedTime24 === slot.time24;
                              return (
                                <button
                                  key={slot.time24}
                                  type="button"
                                  disabled={slot.isBooked}
                                  onClick={() => {
                                    setSelectedTime24(slot.time24);
                                    setErrors({});
                                  }}
                                  aria-pressed={isSelected}
                                  className={`min-h-[44px] rounded-[10px] border px-2 text-[14px] font-medium tabular-nums transition-all ${
                                    slot.isBooked
                                      ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] line-through cursor-not-allowed'
                                      : isSelected
                                        ? 'border-[#1B3B6F] bg-[#1B3B6F] text-white font-semibold cursor-pointer'
                                        : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#1B3B6F] hover:text-[#1B3B6F] active:scale-[0.97] cursor-pointer'
                                  }`}
                                >
                                  {slot.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Continue Trigger */}
                <div className="mt-6 pt-4 border-t border-[#E2E8F0]">
                  {errors.slot && (
                    <p
                      key={`slot-err-${shakeTick}`}
                      role="alert"
                      className="mb-3 flex items-center gap-1.5 text-[13px] font-medium text-[#DC2626] animate-gentle-shake"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
                      <span>{errors.slot}</span>
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleAdvanceToStep2}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#1B3B6F] px-5 text-[15px] font-semibold text-white hover:bg-[#142D56] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span>
                      {selectedTime24
                        ? `Continue with ${formatTime12(selectedTime24)}`
                        : 'Continue to Your Info'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleConfirmSubmit} noValidate className="space-y-5">
            {/* Selected Slot Summary Strip with Change Time Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#0F172A]">
                  {activeService.name} ({activeService.durationMinutes} min)
                </p>
                <p className="mt-0.5 text-[13px] text-[#334155] tabular-nums">
                  {formatReadableDate(selectedDateISO)} at {formatTime12(selectedTime24)} {BUSINESS.timezoneAbbr} — {visitMode === 'in-person' ? 'In-Person Visit' : 'Phone Consultation'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setStep(1);
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] font-semibold text-[#0F172A] hover:border-[#1B3B6F] hover:text-[#1B3B6F] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                Change Time
              </button>
            </div>

            {/* Client Information Form Fields */}
            <div
              key={`form-shake-${shakeTick}`}
              className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${
                Object.keys(errors).length > 0 ? 'animate-gentle-shake' : ''
              }`}
            >
              <div>
                <label
                  htmlFor={`${idPrefix}-name`}
                  className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                >
                  Full Name <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id={`${idPrefix}-name`}
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  placeholder="Jane Miller"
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
                  htmlFor={`${idPrefix}-phone`}
                  className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                >
                  Phone Number <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id={`${idPrefix}-phone`}
                  type="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  onBlur={() => setPhone((prev) => formatUSPhone(prev))}
                  placeholder="(260) 555-0194"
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

              <div className="sm:col-span-2">
                <label
                  htmlFor={`${idPrefix}-email`}
                  className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                >
                  Email Address <span className="font-normal text-[#64748B]">(optional, for confirmation)</span>
                </label>
                <input
                  id={`${idPrefix}-email`}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  placeholder="jane@example.com"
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

              <div className="sm:col-span-2">
                <label
                  htmlFor={`${idPrefix}-notes`}
                  className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
                >
                  Notes <span className="font-normal text-[#64748B]">(optional)</span>
                </label>
                <textarea
                  id={`${idPrefix}-notes`}
                  rows={3}
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    if (errors.notes) setErrors((prev) => ({ ...prev, notes: '' }));
                  }}
                  placeholder="Briefly describe whether this is for personal taxes, business returns, or ongoing bookkeeping."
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
                    For your security, please do not enter Social Security numbers or sensitive tax documents here.
                  </p>
                )}
              </div>
            </div>

            {/* Symmetrical Paired Actions: Back & Confirm */}
            <div className="pt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setStep(1);
                }}
                disabled={submitting}
                className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-4 text-[15px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC] active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] bg-[#1B3B6F] px-4 text-[15px] font-semibold text-white hover:bg-[#142D56] active:scale-[0.98] disabled:opacity-70 transition-all cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Booking…</span>
                  </>
                ) : (
                  <span>Confirm Appointment</span>
                )}
              </button>
            </div>
          </form>
        )}

        {step === 3 && confirmed && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 310, damping: 28 }}
            className="space-y-6"
          >
            <div className="flex items-start gap-3.5">
              <motion.span
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 340, damping: 22 }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D] shrink-0"
              >
                <Check className="h-5 w-5" strokeWidth={2.5} />
              </motion.span>
              <div>
                <h4 className="font-[var(--font-display)] text-[21px] font-bold text-[#0F172A]">
                  Appointment Confirmed
                </h4>
                <p className="mt-1 text-[14px] text-[#334155]">
                  Your time with {BUSINESS.owner} is reserved. Save this confirmation to your calendar below.
                </p>
              </div>
            </div>

            {/* Receipt-Rule Confirmation Summary (Hard-left labels, hard-right bold tabular values) */}
            <dl className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0] text-[14px]">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#64748B]">Reference Code</dt>
                <dd className="font-bold text-[#1B3B6F] tabular-nums text-right">
                  {confirmed.referenceCode}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#64748B]">Service</dt>
                <dd className="font-semibold text-[#0F172A] text-right">
                  {confirmed.serviceName} ({confirmed.durationMinutes} min)
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#64748B]">Date &amp; Time</dt>
                <dd className="font-semibold text-[#0F172A] tabular-nums text-right">
                  {formatReadableDate(confirmed.dateISO)} at {formatTime12(confirmed.time24)} {BUSINESS.timezoneAbbr}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#64748B]">Format</dt>
                <dd className="font-semibold text-[#0F172A] text-right">
                  {confirmed.visitMode === 'in-person' ? 'In-Person Visit' : 'Phone Consultation'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#64748B]">Client</dt>
                <dd className="font-semibold text-[#0F172A] text-right">
                  {confirmed.name}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#64748B]">Phone</dt>
                <dd className="font-semibold text-[#0F172A] tabular-nums text-right">
                  {confirmed.phone}
                </dd>
              </div>
              {confirmed.email && (
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-[#64748B]">Email</dt>
                  <dd className="font-semibold text-[#0F172A] text-right break-all">
                    {confirmed.email}
                  </dd>
                </div>
              )}
            </dl>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => triggerICSDownload(confirmed)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] bg-[#1B3B6F] px-5 text-[15px] font-semibold text-white hover:bg-[#142D56] active:scale-[0.98] transition-all cursor-pointer"
              >
                Add to My Calendar (.ics)
              </button>

              <button
                type="button"
                onClick={handleBookAnother}
                className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-5 text-[15px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC] active:scale-[0.98] transition-all cursor-pointer"
              >
                Book Another Appointment
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Subtle Scheduler Footer Fallback Strip */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-3.5 sm:px-6 py-2 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] text-[#64748B]">
        <span className="inline-flex flex-wrap items-center gap-x-1">
          <span>Need a different time? Call</span>
          <a
            href={BUSINESS.phonePrimaryHref}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center font-semibold text-[#0F172A] hover:text-[#1B3B6F] tabular-nums"
          >
            {BUSINESS.phonePrimary}
          </a>
        </span>
        {safeExternalBooking && (
          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#1B3B6F] hover:underline"
          >
            <span>Open direct booking page</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
          </a>
        )}
      </div>
    </div>
  );
}
