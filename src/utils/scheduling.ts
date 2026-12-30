import { BUSINESS, SCHEDULER_SERVICES } from '../config/business';

export type VisitMode = 'in-person' | 'phone';

export interface BookedBlock {
  dateISO: string; // YYYY-MM-DD
  time24: string; // HH:MM (24-hour)
  durationMinutes: number;
  serviceId?: string;
  referenceCode?: string;
}

export interface TimeSlotOption {
  time24: string;
  label: string;
  period: 'day' | 'evening';
  isBooked: boolean;
  isPast: boolean;
}

export interface CalendarCell {
  dateISO: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
  isPast: boolean;
  isToday: boolean;
  isSelectable: boolean;
}

export interface BookingFormInput {
  serviceId: string;
  visitMode: VisitMode;
  dateISO: string;
  time24: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
}

export interface ConfirmedAppointment extends BookingFormInput {
  serviceName: string;
  durationMinutes: number;
  referenceCode: string;
  createdAtISO: string;
  syncedToCalendar: boolean;
}

export interface ContactInquiryInput {
  visitMode: VisitMode;
  serviceId: string;
  name: string;
  phone: string;
  email: string;
  preferredDate: string;
  timeWindow: string;
  notes: string;
}

export interface SavedInquiry extends ContactInquiryInput {
  id: string;
  serviceName: string;
  submittedAtISO: string;
}

export const SCHEDULE_START_HOUR = 9; // 9:00 AM
export const SCHEDULE_END_HOUR = 19; // Last slot finishes by 7:30 PM (starts up to 7:00 PM for evening appointments)
export const SLOT_INCREMENT_MINUTES = 30;

const LOCAL_BOOKINGS_KEY = 'baker_tax_booked_slots_v1';
const LOCAL_INQUIRIES_KEY = 'baker_tax_visitor_inquiries_v1';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateISO(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateISO(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function time24ToMinutes(time24: string): number {
  const [h, m] = time24.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime24(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function formatTime12(time24: string): string {
  const [hRaw, mRaw] = time24.split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${pad2(mRaw)} ${period}`;
}

export function formatReadableDate(dateISO: string): string {
  const d = parseDateISO(dateISO);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isWeekendDate(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

/**
 * Returns the nearest selectable weekday on or after `now`.
 * If today is a weekday and all slots have already passed, advances to the next weekday.
 */
export function getInitialSelectableDateISO(now: Date = new Date()): string {
  const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const lastSlotStartMinutes = SCHEDULE_END_HOUR * 60;

  // If today is a weekday but after the last bookable slot, advance to tomorrow first
  if (!isWeekendDate(candidate) && nowMinutes >= lastSlotStartMinutes - 15) {
    candidate.setDate(candidate.getDate() + 1);
  }

  while (isWeekendDate(candidate)) {
    candidate.setDate(candidate.getDate() + 1);
  }
  return toDateISO(candidate);
}

/**
 * Builds a 42-cell (6-row × 7-col, Sun–Sat) calendar grid for a given month.
 */
export function buildMonthGrid(year: number, monthIndex: number, now: Date = new Date()): CalendarCell[] {
  const todayISO = toDateISO(now);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startDayOfWeek = firstOfMonth.getDay(); // 0 = Sun
  const gridStart = new Date(year, monthIndex, 1 - startDayOfWeek);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    const dateISO = toDateISO(d);
    const inCurrentMonth = d.getMonth() === monthIndex;
    const isWeekend = isWeekendDate(d);
    const isPast = d.getTime() < todayMidnight;
    const isToday = dateISO === todayISO;
    const isSelectable = inCurrentMonth && !isWeekend && !isPast;

    cells.push({
      dateISO,
      dayNumber: d.getDate(),
      inCurrentMonth,
      isWeekend,
      isPast,
      isToday,
      isSelectable,
    });
  }
  return cells;
}

/**
 * Computes available 30-minute time slots for a date & service duration.
 * - Automatically hides already-passed times on today's date (`visibleSlots` filters them out, while `hiddenPastCount` reports how many were hidden).
 * - Flags future colliding/booked slots with `isBooked: true` so they render crossed out and disabled.
 */
export function generateDaySlots(params: {
  dateISO: string;
  durationMinutes: number;
  bookedBlocks: BookedBlock[];
  now?: Date;
}): {
  slots: TimeSlotOption[];
  hiddenPastCount: number;
} {
  const { dateISO, durationMinutes, bookedBlocks, now = new Date() } = params;
  const todayISO = toDateISO(now);
  const isToday = dateISO === todayISO;
  // Require a 15-minute buffer before a same-day slot
  const cutoffMinutes = isToday ? now.getHours() * 60 + now.getMinutes() + 15 : -1;

  const dayBlocks = bookedBlocks
    .filter((b) => b.dateISO === dateISO)
    .map((b) => {
      const start = time24ToMinutes(b.time24);
      return { start, end: start + Math.max(15, b.durationMinutes) };
    });

  const slots: TimeSlotOption[] = [];
  let hiddenPastCount = 0;

  const startMinutes = SCHEDULE_START_HOUR * 60;
  const lastStartMinutes = SCHEDULE_END_HOUR * 60;

  for (let m = startMinutes; m <= lastStartMinutes; m += SLOT_INCREMENT_MINUTES) {
    const slotEnd = m + durationMinutes;
    // Allow evening appointments up to 7:30 PM finish (or 8:00 PM for 60-min 7:00 PM slot)
    if (slotEnd > 20 * 60) continue;

    if (isToday && m < cutoffMinutes) {
      hiddenPastCount += 1;
      continue;
    }

    const collides = dayBlocks.some((block) => m < block.end && slotEnd > block.start);
    const time24 = minutesToTime24(m);

    slots.push({
      time24,
      label: formatTime12(time24),
      period: m < 17 * 60 ? 'day' : 'evening',
      isBooked: collides,
      isPast: false,
    });
  }

  return { slots, hiddenPastCount };
}

/**
 * Generates a concise deterministic-format reference code (e.g. BBT-4829).
 */
export function generateReferenceCode(seed?: string): string {
  if (seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
    }
    return `BBT-${1000 + Math.abs(hash)}`;
  }
  const num = Math.floor(1000 + Math.random() * 9000);
  return `BBT-${num}`;
}

/**
 * Formats a US 10-digit phone number cleanly on blur: (260) 920-0120.
 */
export function formatUSPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const trimmed = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (trimmed.length === 10) {
    return `(${trimmed.slice(0, 3)}) ${trimmed.slice(3, 6)}-${trimmed.slice(6)}`;
  }
  return raw.trim();
}

export function isValidUSPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  const normalized = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  return normalized.length === 10;
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true; // optional email unless checked as required
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Detects if a visitor accidentally typed an SSN-like pattern (###-##-####) in notes.
 */
export function containsSensitiveTaxPattern(text: string): boolean {
  return /\b\d{3}-\d{2}-\d{4}\b/.test(text);
}

export function validateBookingInfo(input: {
  name: string;
  phone: string;
  email: string;
  notes: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }
  if (!isValidUSPhone(input.phone)) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }
  if (input.email.trim() && !isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address or leave this field blank.';
  }
  if (containsSensitiveTaxPattern(input.notes)) {
    errors.notes = 'For your privacy, please remove Social Security numbers from this form.';
  }
  return errors;
}

export function validateContactInquiry(input: ContactInquiryInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }
  if (!isValidUSPhone(input.phone)) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }
  if (input.email.trim() && !isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (containsSensitiveTaxPattern(input.notes)) {
    errors.notes = 'For your security, please do not include Social Security numbers or sensitive tax IDs here.';
  }
  return errors;
}

/**
 * Validates external booking URLs so unsafe protocols (javascript:, data:) are never rendered.
 */
export function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function escapeICS(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatICSLocalDateTime(dateISO: string, time24: string, addMinutes = 0): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const totalMins = time24ToMinutes(time24) + addMinutes;
  const dt = new Date(y, (m || 1) - 1, d || 1, Math.floor(totalMins / 60), totalMins % 60, 0);
  return `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`;
}

/**
 * Generates an RFC5545-compliant `.ics` file for 1-click calendar downloads.
 */
export function buildAppointmentICS(appt: ConfirmedAppointment): string {
  const dtStart = formatICSLocalDateTime(appt.dateISO, appt.time24, 0);
  const dtEnd = formatICSLocalDateTime(appt.dateISO, appt.time24, appt.durationMinutes);
  const stampDate = new Date(appt.createdAtISO || Date.now());
  const dtStamp = `${stampDate.getUTCFullYear()}${pad2(stampDate.getUTCMonth() + 1)}${pad2(stampDate.getUTCDate())}T${pad2(stampDate.getUTCHours())}${pad2(stampDate.getUTCMinutes())}${pad2(stampDate.getUTCSeconds())}Z`;

  const modeLabel = appt.visitMode === 'in-person' ? 'In-Person Appointment' : 'Phone Consultation';
  const summary = `${BUSINESS.name} — ${appt.serviceName}`;
  const location =
    appt.visitMode === 'in-person'
      ? BUSINESS.addressFull
      : `Phone Call (${BUSINESS.phonePrimary})`;
  const descriptionLines = [
    `Reference: ${appt.referenceCode}`,
    `Service: ${appt.serviceName} (${appt.durationMinutes} min)`,
    `Format: ${modeLabel}`,
    `Accountant: ${BUSINESS.owner}`,
    `Phone: ${BUSINESS.phonePrimary}`,
    appt.notes.trim() ? `Notes: ${appt.notes.trim()}` : '',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Baker Bookkeeping & Tax//Native Scheduler//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${appt.referenceCode.toLowerCase()}@bakerbookkeepingandtax.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=${BUSINESS.timezone}:${dtStart}`,
    `DTEND;TZID=${BUSINESS.timezone}:${dtEnd}`,
    `SUMMARY:${escapeICS(summary)}`,
    `LOCATION:${escapeICS(location)}`,
    `DESCRIPTION:${escapeICS(descriptionLines.join('\n'))}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function triggerICSDownload(appt: ConfirmedAppointment): void {
  const content = buildAppointmentICS(appt);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `baker-tax-${appt.dateISO}-${appt.referenceCode.toLowerCase()}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// LocalStorage persistence for booked slots & visitor inquiries
export function loadLocalBookedSlots(): BookedBlock[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_BOOKINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalBookedSlot(block: BookedBlock): BookedBlock[] {
  const existing = loadLocalBookedSlots();
  const next = [...existing, block];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }
  return next;
}

export function loadSavedInquiries(): SavedInquiry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_INQUIRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVisitorInquiry(inquiry: SavedInquiry): SavedInquiry[] {
  const existing = loadSavedInquiries();
  const next = [inquiry, ...existing].slice(0, 10);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_INQUIRIES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }
  return next;
}

export function clearVisitorInquiries(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_INQUIRIES_KEY);
  } catch {
    // Ignore
  }
}

export function getServiceById(serviceId: string) {
  return SCHEDULER_SERVICES.find((s) => s.id === serviceId) || SCHEDULER_SERVICES[0];
}

// Optional live Google Apps Script Web App integration (VITE_APPS_SCRIPT_URL)
const APPS_SCRIPT_URL = (import.meta.env?.VITE_APPS_SCRIPT_URL as string | undefined)?.trim() || '';

export async function fetchRemoteBusySlots(dateISO: string): Promise<BookedBlock[]> {
  if (!APPS_SCRIPT_URL || !isSafeExternalUrl(APPS_SCRIPT_URL)) return [];
  try {
    const url = new URL(APPS_SCRIPT_URL);
    url.searchParams.set('action', 'slots');
    url.searchParams.set('date', dateISO);
    const response = await fetch(url.toString(), { method: 'GET' });
    if (!response.ok) return [];
    const data = await response.json();
    if (!Array.isArray(data?.busy)) return [];
    return data.busy
      .filter((item: unknown): item is { time24: string; durationMinutes: number } => {
        if (!item || typeof item !== 'object') return false;
        const candidate = item as Record<string, unknown>;
        return typeof candidate.time24 === 'string' && typeof candidate.durationMinutes === 'number';
      })
      .map((item: { time24: string; durationMinutes: number }) => ({
        dateISO,
        time24: item.time24,
        durationMinutes: item.durationMinutes,
      }));
  } catch {
    return [];
  }
}

export async function submitToAppsScript(payload: Record<string, unknown>): Promise<boolean> {
  if (!APPS_SCRIPT_URL || !isSafeExternalUrl(APPS_SCRIPT_URL)) return false;
  try {
    const response = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch {
    return false;
  }
}
