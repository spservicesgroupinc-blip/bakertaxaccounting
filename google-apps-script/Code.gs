/**
 * Baker Bookkeeping & Tax — Turnkey Google Apps Script Web App
 *
 * Capabilities:
 *  - doGet(?action=slots&date=YYYY-MM-DD): returns anonymous { busy: [{ time24, durationMinutes }] }
 *    blocks from Google Calendar without exposing private event titles or attendee details.
 *  - doPost(JSON): acquires ScriptLock, checks for exact-time collisions, creates a Google Calendar
 *    event (for appointments), logs a formula-sanitized row to Google Sheets, and sends HTML-escaped
 *    confirmation emails to the client and business owner.
 */

var CONFIG = {
  BUSINESS_NAME: 'Baker Bookkeeping & Tax',
  OWNER_NAME: 'Julia Baker',
  OWNER_EMAIL: 'bakerbookkeepingandtax@gmail.com',
  PRIMARY_PHONE: '(260) 920-0120',
  CALENDAR_ID: 'primary',
  TIMEZONE: 'America/Indiana/Indianapolis',
  SHEET_APPOINTMENTS: 'Appointments',
  SHEET_INQUIRIES: 'Inquiries',
};

/**
 * Prevents spreadsheet formula injection (CSV/Excel/Sheets formulas starting with =, +, -, @, tab, CR).
 */
function sanitizeSheetCell(value) {
  var str = value == null ? '' : String(value).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

/**
 * Escapes HTML special characters for safe email templates.
 */
function escapeHtml(value) {
  var str = value == null ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * GET ?action=slots&date=YYYY-MM-DD
 * Returns only anonymous start time (HH:MM) and durationMinutes blocks.
 */
function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) || '';
    var dateISO = (e && e.parameter && e.parameter.date) || '';

    if (action !== 'slots' || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
      return jsonResponse({ ok: false, error: 'Invalid query parameters.' });
    }

    var parts = dateISO.split('-');
    var year = Number(parts[0]);
    var month = Number(parts[1]) - 1;
    var day = Number(parts[2]);

    var dayStart = new Date(year, month, day, 0, 0, 0);
    var dayEnd = new Date(year, month, day, 23, 59, 59);

    var calendar = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID) || CalendarApp.getDefaultCalendar();
    var events = calendar.getEvents(dayStart, dayEnd);
    var busy = [];

    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.isAllDayEvent()) {
        busy.push({ time24: '08:00', durationMinutes: 720 });
        continue;
      }
      var start = ev.getStartTime();
      var end = ev.getEndTime();
      var hh = ('0' + start.getHours()).slice(-2);
      var mm = ('0' + start.getMinutes()).slice(-2);
      var duration = Math.max(15, Math.round((end.getTime() - start.getTime()) / 60000));
      busy.push({ time24: hh + ':' + mm, durationMinutes: duration });
    }

    return jsonResponse({ ok: true, date: dateISO, busy: busy });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Unable to fetch busy slots.' });
  }
}

/**
 * POST JSON body for either `type: "appointment"` or `type: "inquiry"`.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonResponse({ ok: false, error: 'Scheduler is busy. Please try again.' });
  }

  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    if (data.type === 'inquiry') {
      logInquiryRow(data);
      sendOwnerInquiryEmail(data);
      return jsonResponse({ ok: true, type: 'inquiry' });
    }

    // Validate required appointment fields
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.dateISO || '') || !/^\d{2}:\d{2}$/.test(data.time24 || '')) {
      return jsonResponse({ ok: false, error: 'Invalid date or time format.' });
    }

    var dParts = data.dateISO.split('-');
    var tParts = data.time24.split(':');
    var durationMinutes = Math.max(15, Math.min(180, Number(data.durationMinutes) || 45));

    var startTime = new Date(
      Number(dParts[0]),
      Number(dParts[1]) - 1,
      Number(dParts[2]),
      Number(tParts[0]),
      Number(tParts[1]),
      0
    );
    var endTime = new Date(startTime.getTime() + durationMinutes * 60000);

    var calendar = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID) || CalendarApp.getDefaultCalendar();
    var conflicting = calendar.getEvents(startTime, endTime);
    if (conflicting.length > 0) {
      return jsonResponse({ ok: false, error: 'That time slot is no longer available.' });
    }

    var modeLabel = data.visitMode === 'in-person' ? 'In-Person Visit' : 'Phone Call';
    var title = CONFIG.BUSINESS_NAME + ' — ' + (data.serviceName || 'Appointment') + ' (' + (data.name || 'Client') + ')';
    var description = [
      'Reference: ' + (data.referenceCode || ''),
      'Client: ' + (data.name || ''),
      'Phone: ' + (data.phone || ''),
      'Email: ' + (data.email || 'Not provided'),
      'Format: ' + modeLabel,
      'Notes: ' + (data.notes || 'None'),
    ].join('\n');

    calendar.createEvent(title, startTime, endTime, { description: description });

    logAppointmentRow(data, modeLabel);
    sendConfirmationEmails(data, modeLabel);

    return jsonResponse({ ok: true, referenceCode: data.referenceCode || '' });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Unable to complete booking request.' });
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateSheet(sheetName, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return null;
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
  }
  return sheet;
}

function logAppointmentRow(data, modeLabel) {
  var sheet = getOrCreateSheet(CONFIG.SHEET_APPOINTMENTS, [
    'Timestamp',
    'Reference',
    'Date',
    'Time',
    'Duration (min)',
    'Service',
    'Format',
    'Client Name',
    'Phone',
    'Email',
    'Notes',
  ]);
  if (!sheet) return;
  sheet.appendRow([
    new Date(),
    sanitizeSheetCell(data.referenceCode),
    sanitizeSheetCell(data.dateISO),
    sanitizeSheetCell(data.timeLabel || data.time24),
    sanitizeSheetCell(data.durationMinutes),
    sanitizeSheetCell(data.serviceName),
    sanitizeSheetCell(modeLabel),
    sanitizeSheetCell(data.name),
    sanitizeSheetCell(data.phone),
    sanitizeSheetCell(data.email),
    sanitizeSheetCell(data.notes),
  ]);
}

function logInquiryRow(data) {
  var sheet = getOrCreateSheet(CONFIG.SHEET_INQUIRIES, [
    'Timestamp',
    'Reference',
    'Type',
    'Service',
    'Client Name',
    'Phone',
    'Email',
    'Preferred Date',
    'Time Window',
    'Notes',
  ]);
  if (!sheet) return;
  sheet.appendRow([
    new Date(),
    sanitizeSheetCell(data.id),
    sanitizeSheetCell(data.visitMode),
    sanitizeSheetCell(data.serviceName),
    sanitizeSheetCell(data.name),
    sanitizeSheetCell(data.phone),
    sanitizeSheetCell(data.email),
    sanitizeSheetCell(data.preferredDate),
    sanitizeSheetCell(data.timeWindow),
    sanitizeSheetCell(data.notes),
  ]);
}

function sendConfirmationEmails(data, modeLabel) {
  var safeName = escapeHtml(data.name);
  var safeService = escapeHtml(data.serviceName);
  var safeDate = escapeHtml(data.dateISO);
  var safeTime = escapeHtml(data.timeLabel || data.time24);
  var safePhone = escapeHtml(data.phone);
  var safeEmail = escapeHtml(data.email || 'Not provided');
  var safeRef = escapeHtml(data.referenceCode);
  var safeNotes = escapeHtml(data.notes || 'None');
  var safeMode = escapeHtml(modeLabel);

  // Owner alert
  MailApp.sendEmail({
    to: CONFIG.OWNER_EMAIL,
    subject: 'New Appointment (' + safeRef + '): ' + safeName + ' — ' + safeDate + ' ' + safeTime,
    htmlBody:
      '<div style="font-family:Arial,sans-serif;color:#0F172A;line-height:1.6;">' +
      '<h2 style="margin:0 0 12px;">New Appointment Scheduled</h2>' +
      '<p><strong>Reference:</strong> ' + safeRef + '<br>' +
      '<strong>Service:</strong> ' + safeService + '<br>' +
      '<strong>Date &amp; Time:</strong> ' + safeDate + ' at ' + safeTime + ' ET<br>' +
      '<strong>Format:</strong> ' + safeMode + '<br>' +
      '<strong>Client:</strong> ' + safeName + '<br>' +
      '<strong>Phone:</strong> ' + safePhone + '<br>' +
      '<strong>Email:</strong> ' + safeEmail + '<br>' +
      '<strong>Notes:</strong> ' + safeNotes + '</p>' +
      '</div>',
  });

  // Client confirmation (if email provided)
  if (data.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email).trim())) {
    MailApp.sendEmail({
      to: String(data.email).trim(),
      subject: 'Appointment Confirmed (' + safeRef + ') — ' + CONFIG.BUSINESS_NAME,
      htmlBody:
        '<div style="font-family:Arial,sans-serif;color:#0F172A;line-height:1.6;">' +
        '<h2 style="margin:0 0 12px;">Appointment Confirmed</h2>' +
        '<p>Hello ' + safeName + ',</p>' +
        '<p>Your appointment with ' + escapeHtml(CONFIG.OWNER_NAME) + ' at ' + escapeHtml(CONFIG.BUSINESS_NAME) + ' is confirmed.</p>' +
        '<p><strong>Reference:</strong> ' + safeRef + '<br>' +
        '<strong>Service:</strong> ' + safeService + '<br>' +
        '<strong>Date &amp; Time:</strong> ' + safeDate + ' at ' + safeTime + ' ET<br>' +
        '<strong>Format:</strong> ' + safeMode + '</p>' +
        '<p>If you need to reschedule, please call ' + escapeHtml(CONFIG.PRIMARY_PHONE) + '.</p>' +
        '</div>',
    });
  }
}

function sendOwnerInquiryEmail(data) {
  MailApp.sendEmail({
    to: CONFIG.OWNER_EMAIL,
    subject: 'Website Callback Request (' + escapeHtml(data.id) + ') — ' + escapeHtml(data.name),
    htmlBody:
      '<div style="font-family:Arial,sans-serif;color:#0F172A;line-height:1.6;">' +
      '<h2 style="margin:0 0 12px;">New Website Inquiry</h2>' +
      '<p><strong>Reference:</strong> ' + escapeHtml(data.id) + '<br>' +
      '<strong>Type:</strong> ' + escapeHtml(data.visitMode) + '<br>' +
      '<strong>Service:</strong> ' + escapeHtml(data.serviceName) + '<br>' +
      '<strong>Name:</strong> ' + escapeHtml(data.name) + '<br>' +
      '<strong>Phone:</strong> ' + escapeHtml(data.phone) + '<br>' +
      '<strong>Email:</strong> ' + escapeHtml(data.email || 'Not provided') + '<br>' +
      '<strong>Preferred Date:</strong> ' + escapeHtml(data.preferredDate || 'Flexible') + '<br>' +
      '<strong>Time Window:</strong> ' + escapeHtml(data.timeWindow) + '<br>' +
      '<strong>Notes:</strong> ' + escapeHtml(data.notes || 'None') + '</p>' +
      '</div>',
  });
}
