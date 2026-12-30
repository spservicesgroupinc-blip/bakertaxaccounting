import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAppointmentICS,
  buildMonthGrid,
  containsSensitiveTaxPattern,
  formatTime12,
  formatUSPhone,
  generateDaySlots,
  getInitialSelectableDateISO,
  isSafeExternalUrl,
  validateBookingInfo,
  validateContactInquiry,
} from './scheduling';

test('generateDaySlots hides already-passed times on today and reports hiddenPastCount', () => {
  // Wednesday, July 15, 2026 at 11:20 AM local time (15-min buffer => cutoff 11:35 AM => 12:00 PM is first visible slot)
  const now = new Date(2026, 6, 15, 11, 20, 0);
  const { slots, hiddenPastCount } = generateDaySlots({
    dateISO: '2026-07-15',
    durationMinutes: 45,
    bookedBlocks: [],
    now,
  });

  // 09:00, 09:30, 10:00, 10:30, 11:00, 11:30 => 6 hidden past slots
  assert.equal(hiddenPastCount, 6);
  assert.equal(slots[0]?.time24, '12:00');
  assert.equal(slots.some((s) => s.period === 'evening'), true);
});

test('generateDaySlots flags colliding slots based on duration overlap', () => {
  const now = new Date(2026, 6, 14, 8, 0, 0);
  // Existing 60-min booking at 10:00 (blocks 10:00–11:00)
  const booked = [{ dateISO: '2026-07-15', time24: '10:00', durationMinutes: 60 }];

  // Checking a 45-min service on 2026-07-15:
  // 09:30 (09:30–10:15) collides with 10:00–11:00 -> booked
  // 10:00 (10:00–10:45) collides -> booked
  // 10:30 (10:30–11:15) collides -> booked
  // 09:00 (09:00–09:45) clear -> open
  // 11:00 (11:00–11:45) clear -> open
  const { slots } = generateDaySlots({
    dateISO: '2026-07-15',
    durationMinutes: 45,
    bookedBlocks: booked,
    now,
  });

  const byTime = Object.fromEntries(slots.map((s) => [s.time24, s.isBooked]));
  assert.equal(byTime['09:00'], false);
  assert.equal(byTime['09:30'], true);
  assert.equal(byTime['10:00'], true);
  assert.equal(byTime['10:30'], true);
  assert.equal(byTime['11:00'], false);
});

test('buildMonthGrid disables weekends and past dates', () => {
  // Wednesday, July 15, 2026
  const now = new Date(2026, 6, 15, 9, 0, 0);
  const cells = buildMonthGrid(2026, 6, now);

  assert.equal(cells.length, 42);

  const pastWeekday = cells.find((c) => c.dateISO === '2026-07-14');
  const today = cells.find((c) => c.dateISO === '2026-07-15');
  const saturday = cells.find((c) => c.dateISO === '2026-07-18');
  const monday = cells.find((c) => c.dateISO === '2026-07-20');

  assert.equal(pastWeekday?.isSelectable, false);
  assert.equal(today?.isSelectable, true);
  assert.equal(today?.isToday, true);
  assert.equal(saturday?.isWeekend, true);
  assert.equal(saturday?.isSelectable, false);
  assert.equal(monday?.isSelectable, true);
});

test('getInitialSelectableDateISO skips weekends and late-evening cutoffs', () => {
  // Saturday July 18, 2026 -> advances to Monday July 20
  assert.equal(getInitialSelectableDateISO(new Date(2026, 6, 18, 10, 0, 0)), '2026-07-20');
  // Friday July 17, 2026 at 7:05 PM -> advances past weekend to Monday July 20
  assert.equal(getInitialSelectableDateISO(new Date(2026, 6, 17, 19, 5, 0)), '2026-07-20');
});

test('buildAppointmentICS produces RFC5545 compliant calendar content', () => {
  const ics = buildAppointmentICS({
    serviceId: 'tax-preparation',
    serviceName: 'Tax Preparation & Electronic Filing',
    durationMinutes: 60,
    visitMode: 'in-person',
    dateISO: '2026-07-20',
    time24: '17:30',
    name: 'Jane Miller',
    phone: '(260) 555-0194',
    email: 'jane@example.com',
    notes: 'Personal & small business return, questions about deductions',
    referenceCode: 'BBT-4821',
    createdAtISO: '2026-07-15T14:00:00.000Z',
    syncedToCalendar: false,
  });

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('DTSTART;TZID=America/Indiana/Indianapolis:20260720T173000\r\n'));
  assert.ok(ics.includes('DTEND;TZID=America/Indiana/Indianapolis:20260720T183000\r\n'));
  assert.ok(ics.includes('UID:bbt-4821@bakerbookkeepingandtax.local\r\n'));
  assert.ok(ics.includes('END:VCALENDAR\r\n'));
});

test('phone formatting, validation, and SSN safety guard behave strictly', () => {
  assert.equal(formatUSPhone('2609200120'), '(260) 920-0120');
  assert.equal(formatUSPhone('1-260-309-8129'), '(260) 309-8129');
  assert.equal(formatTime12('17:30'), '5:30 PM');
  assert.equal(formatTime12('09:00'), '9:00 AM');

  const emptyErrors = validateBookingInfo({ name: '', phone: '123', email: 'bad-email', notes: '' });
  assert.ok(emptyErrors.name);
  assert.ok(emptyErrors.phone);
  assert.ok(emptyErrors.email);

  assert.equal(containsSensitiveTaxPattern('My SSN is 123-45-6789'), true);
  const ssnErrors = validateContactInquiry({
    visitMode: 'phone',
    serviceId: 'tax-preparation',
    name: 'David Collins',
    phone: '(260) 555-0148',
    email: 'david@example.com',
    preferredDate: '',
    timeWindow: 'Any',
    notes: 'SSN 123-45-6789',
  });
  assert.ok(ssnErrors.notes);

  const validErrors = validateBookingInfo({
    name: 'Jane Miller',
    phone: '(260) 555-0194',
    email: '',
    notes: 'Looking forward to meeting.',
  });
  assert.deepEqual(validErrors, {});
});

test('isSafeExternalUrl allows https/http and blocks unsafe schemes', () => {
  assert.equal(isSafeExternalUrl('https://calendar.app.google/example'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,hi'), false);
  assert.equal(isSafeExternalUrl(''), false);
});
