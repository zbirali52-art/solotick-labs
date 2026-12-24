/**
 * OpenSuite — OpenBook Standalone Script Bundle
 * Zero runtime dependencies, auto-registering custom element.
 * Generated for direct <script src="..."> browser inclusion and CommonJS/AMD.
 */
(function (root, factory) {
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else {
    var exports = factory();
    root.OpenBook = exports.OpenBook;
    root.OpenBookCore = exports.OpenBookCore;
    root.OpenBookElement = exports.OpenBookElement;
  }
}(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

// --- src/book/timezone.js ---

/**
 * OpenBook Timezone Engine
 * Zero-dependency timezone math and formatting using native Intl.DateTimeFormat & UTC arithmetic.
 */

/**
 * Returns the host system's default timezone or 'UTC'.
 * @returns {string}
 */
function getUserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch (_) {
    return 'UTC';
  }
}

/**
 * Validates whether a timezone identifier is recognized by the runtime.
 * @param {string} tz - IANA timezone identifier (e.g., 'America/New_York', 'UTC')
 * @returns {boolean}
 */
function isValidTimezone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Extracts date/time parts from a Date or millisecond timestamp in a specific timezone.
 * @param {Date|number} date - Date object or timestamp
 * @param {string} [timeZone='UTC'] - IANA timezone identifier
 * @returns {{ year: number, month: number, day: number, hour: number, minute: number, second: number }}
 */
function getTimezoneParts(date, timeZone = 'UTC') {
  const d = typeof date === 'number' ? new Date(date) : date;
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false
  });

  const parts = dtf.formatToParts(d);
  let year = 1970, month = 1, day = 1, hour = 0, minute = 0, second = 0;

  for (const part of parts) {
    if (part.type === 'year') year = parseInt(part.value, 10);
    else if (part.type === 'month') month = parseInt(part.value, 10);
    else if (part.type === 'day') day = parseInt(part.value, 10);
    else if (part.type === 'hour') hour = parseInt(part.value, 10);
    else if (part.type === 'minute') minute = parseInt(part.value, 10);
    else if (part.type === 'second') second = parseInt(part.value, 10);
  }

  // Handle midnight 24h edge cases where Intl might return hour=24
  if (hour === 24) hour = 0;

  return { year, month, day, hour, minute, second };
}

/**
 * Converts a local date string (YYYY-MM-DD) and local time string (HH:mm[:ss]) in a given
 * timezone into a precise UTC Date object using convergent iteration.
 * @param {string} dateStr - 'YYYY-MM-DD'
 * @param {string} timeStr - 'HH:mm' or 'HH:mm:ss'
 * @param {string} [timeZone='UTC'] - IANA timezone identifier
 * @returns {Date}
 */
function parseLocalToUtc(dateStr, timeStr, timeZone = 'UTC') {
  if (!dateStr || !timeStr) {
    throw new Error('Both dateStr and timeStr are required');
  }

  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const y = parseInt(yearStr, 10);
  const m = parseInt(monthStr, 10);
  const d = parseInt(dayStr, 10);

  const timeParts = timeStr.split(':');
  const h = parseInt(timeParts[0], 10);
  const min = parseInt(timeParts[1], 10);
  const s = timeParts[2] ? parseInt(timeParts[2], 10) : 0;

  if (timeZone === 'UTC' || timeZone === 'Etc/UTC' || !isValidTimezone(timeZone)) {
    return new Date(Date.UTC(y, m - 1, d, h, min, s));
  }

  const targetUtcMs = Date.UTC(y, m - 1, d, h, min, s);
  let guessUtcMs = targetUtcMs;

  // Refine guess with up to 3 convergence steps
  for (let iter = 0; iter < 3; iter++) {
    const parts = getTimezoneParts(guessUtcMs, timeZone);
    const renderedMs = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    );
    const diff = renderedMs - targetUtcMs;
    if (diff === 0) break;
    guessUtcMs -= diff;
  }

  return new Date(guessUtcMs);
}

/**
 * Returns the offset in minutes (local - UTC) for a given date in a timezone.
 * E.g., New York in EST returns -300 (-5h).
 * @param {Date|number} [date=new Date()]
 * @param {string} [timeZone='UTC']
 * @returns {number}
 */
function getTimezoneOffsetMinutes(date = new Date(), timeZone = 'UTC') {
  const d = typeof date === 'number' ? new Date(date) : date;
  const parts = getTimezoneParts(d, timeZone);
  const renderedUtcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  return Math.round((renderedUtcMs - d.getTime()) / 60000);
}

/**
 * Formats timezone abbreviation (e.g., 'EST', 'PDT', 'IST', 'GMT+5:30').
 * @param {Date|number} [date=new Date()]
 * @param {string} [timeZone='UTC']
 * @returns {string}
 */
function getTimezoneAbbr(date = new Date(), timeZone = 'UTC') {
  const d = typeof date === 'number' ? new Date(date) : date;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short'
    }).formatToParts(d);
    const tzPart = parts.find(p => p.type === 'timeZoneName');
    return tzPart ? tzPart.value : timeZone;
  } catch (_) {
    return timeZone;
  }
}

/**
 * Formats a Date or timestamp into a localized time string.
 * @param {Date|number} date
 * @param {string} [timeZone='UTC']
 * @param {{ hour12?: boolean, showSeconds?: boolean }} [options={}]
 * @returns {string}
 */
function formatTime(date, timeZone = 'UTC', options = {}) {
  const { hour12 = false, showSeconds = false } = options;
  const d = typeof date === 'number' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    second: showSeconds ? '2-digit' : undefined,
    hour12
  }).format(d);
}

/**
 * Formats a Date or timestamp into a localized readable date string.
 * @param {Date|number} date
 * @param {string} [timeZone='UTC']
 * @param {Intl.DateTimeFormatOptions} [options]
 * @returns {string}
 */
function formatDate(date, timeZone = 'UTC', options = {}) {
  const d = typeof date === 'number' ? new Date(date) : date;
  const defaultOptions = {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  };
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    ...defaultOptions,
    ...options
  }).format(d);
}

/**
 * Converts a Date to an ISO 8601 UTC compact timestamp string: YYYYMMDDTHHmmssZ
 * @param {Date|number} date
 * @returns {string}
 */
function getCompactUtcIso(date) {
  const d = typeof date === 'number' ? new Date(date) : date;
  const pad = (n) => String(n).padStart(2, '0');
  const y = d.getUTCFullYear();
  const m = pad(d.getUTCMonth() + 1);
  const day = pad(d.getUTCDate());
  const h = pad(d.getUTCHours());
  const min = pad(d.getUTCMinutes());
  const s = pad(d.getUTCSeconds());
  return `${y}${m}${day}T${h}${min}${s}Z`;
}

/**
 * Formats a slot label e.g., "09:00 - 09:45" or "9:00 AM - 9:45 AM"
 * @param {string} startTimeStr - 'HH:mm'
 * @param {number} durationMinutes
 * @param {{ hour12?: boolean }} [options={}]
 * @returns {string}
 */
function formatSlotLabel(startTimeStr, durationMinutes, options = {}) {
  const { hour12 = false } = options;
  const [h, m] = startTimeStr.split(':').map(Number);
  const startTotalMinutes = h * 60 + m;
  const endTotalMinutes = startTotalMinutes + durationMinutes;

  const formatMin = (totalMin) => {
    let curH = Math.floor(totalMin / 60) % 24;
    const curM = totalMin % 60;
    const mPad = String(curM).padStart(2, '0');
    if (!hour12) {
      return `${String(curH).padStart(2, '0')}:${mPad}`;
    }
    const ampm = curH >= 12 ? 'PM' : 'AM';
    curH = curH % 12;
    if (curH === 0) curH = 12;
    return `${curH}:${mPad} ${ampm}`;
  };

  return `${formatMin(startTotalMinutes)} - ${formatMin(endTotalMinutes)}`;
}

// --- src/book/ics.js ---

/**
 * OpenBook RFC 5545 iCalendar (.ics) Generator
 * Strictly adheres to RFC 5545 specification:
 * - CRLF line breaks (\r\n)
 * - 75-octet line folding with single whitespace continuation
 * - Character escaping (\, ;, ,, \n)
 * - ISO 8601 UTC timestamps (YYYYMMDDTHHmmssZ)
 */



/**
 * Escapes text according to RFC 5545 Section 3.3.11.
 * Characters to escape: backslash (\), semicolon (;), comma (,), and newline.
 * @param {string} text
 * @returns {string}
 */
function escapeIcsText(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Computes UTF-8 byte length for a string in both browser and Node.js environments.
 * @param {string} str
 * @returns {number}
 */
function getUtf8ByteLength(str) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.byteLength(str, 'utf8');
  }
  // Fallback UTF-8 byte counter
  let bytes = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code <= 0x7f) bytes += 1;
    else if (code <= 0x7ff) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4; // surrogate pair
      i++;
    } else bytes += 3;
  }
  return bytes;
}

/**
 * Folds a single content line according to RFC 5545 Section 3.1:
 * Lines of text SHOULD NOT be longer than 75 octets, excluding the line break.
 * Splitting is done by inserting CRLF followed by a single whitespace character.
 * @param {string} line
 * @param {number} [maxOctets=75]
 * @returns {string}
 */
function foldIcsLine(line, maxOctets = 75) {
  if (getUtf8ByteLength(line) <= maxOctets) {
    return line;
  }

  // Iterate by Unicode codepoints using Array.from to prevent breaking surrogate pairs
  const chars = Array.from(line);
  const chunks = [];
  let currentChunk = '';
  let isContinuation = false;

  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    const testChunk = currentChunk + char;
    // Continuation lines start with a single space (1 byte), so content budget is maxOctets - 1
    const allowedLimit = isContinuation ? maxOctets - 1 : maxOctets;

    if (getUtf8ByteLength(testChunk) > allowedLimit && currentChunk.length > 0) {
      chunks.push(isContinuation ? ' ' + currentChunk : currentChunk);
      currentChunk = char;
      isContinuation = true;
    } else {
      currentChunk = testChunk;
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(isContinuation ? ' ' + currentChunk : currentChunk);
  }

  return chunks.join('\r\n');
}

/**
 * Generates a unique event identifier (UID) complying with RFC 5545.
 * @param {string} [prefix='book']
 * @returns {string}
 */
function generateUid(prefix = 'book') {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).substring(2, 10);
  return `${prefix}-${ts}-${rand}@open-suite.org`;
}

/**
 * Generates an RFC 5545 compliant .ics string for an appointment or event.
 * @param {Object} options
 * @param {string} options.summary - Event title / service name
 * @param {string} [options.description] - Description / client notes
 * @param {string} [options.location] - Location or virtual link
 * @param {Date|number} options.startDate - Start time (UTC Date or ms)
 * @param {Date|number} options.endDate - End time (UTC Date or ms)
 * @param {string} [options.uid] - Event UID
 * @param {Date|number} [options.createdDate] - Event creation timestamp
 * @param {string} [options.prodId='-//OpenSource Web Suite//OpenBook v1.0//EN']
 * @returns {string} CRLF-delimited, folded RFC 5545 VCALENDAR payload
 */
function generateIcs(options) {
  const {
    summary,
    description = '',
    location = '',
    startDate,
    endDate,
    uid = generateUid(),
    createdDate = new Date(),
    prodId = '-//OpenSource Web Suite//OpenBook v1.0//EN'
  } = options;

  if (!summary) throw new Error('Event summary is required');
  if (!startDate || !endDate) throw new Error('Both startDate and endDate are required');

  const dtStamp = getCompactUtcIso(createdDate);
  const dtStart = getCompactUtcIso(startDate);
  const dtEnd = getCompactUtcIso(endDate);

  const rawLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${prodId}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    description ? `DESCRIPTION:${escapeIcsText(description)}` : null,
    location ? `LOCATION:${escapeIcsText(location)}` : null,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean);

  const foldedLines = rawLines.map(line => foldIcsLine(line, 75));
  return foldedLines.join('\r\n') + '\r\n';
}

/**
 * Creates a browser-compatible Blob for the .ics content.
 * @param {string} icsContent
 * @returns {Blob|null}
 */
function createIcsBlob(icsContent) {
  if (typeof Blob === 'undefined') return null;
  return new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
}

/**
 * Initiates an automatic client-side download of the .ics file.
 * Safely degrades to no-op and returns false in non-browser runtimes.
 * @param {string} filename - e.g., 'appointment.ics'
 * @param {string} icsContent
 * @returns {boolean}
 */
function downloadIcsFile(filename = 'appointment.ics', icsContent) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const blob = createIcsBlob(icsContent);
  if (!blob) return false;

  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  anchor.click();

  setTimeout(() => {
    document.body.removeChild(anchor);
    window.URL.revokeObjectURL(url);
  }, 100);

  return true;
}

// --- src/book/core.js ---

/**
 * OpenBook Core Engine (Headless)
 * Pure JavaScript domain logic for appointment scheduling, slot calculation,
 * calendar synchronization, and messaging integration.
 * Zero DOM or runtime dependencies. 100% Node.js & browser portable.
 */





/**
 * Sanitizes phone numbers to standard international digits (E.164 compatible).
 * @param {string} phone
 * @returns {string} Digits only
 */
function sanitizePhone(phone) {
  if (!phone) return '';
  return String(phone).replace(/[^\d]/g, '');
}

/**
 * Formats monetary amounts with currency symbol or code.
 * @param {number|string} price
 * @param {string} [currency='$']
 * @returns {string}
 */
function formatPrice(price, currency = '$') {
  if (price === 0 || price === '0' || price === 'free' || price === 'Free') {
    return 'Free';
  }
  const num = typeof price === 'number' ? price : parseFloat(price);
  if (isNaN(num)) return String(price);

  const formattedNum = num.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2
  });

  // Prefix symbols if standard short symbol, otherwise suffix
  if (['$', '€', '£', '₹', '¥'].includes(currency)) {
    return `${currency}${formattedNum}`;
  }
  return `${formattedNum} ${currency}`;
}

class OpenBookCore {
  /**
   * @param {Object} [config={}]
   * @param {Array} [config.services=[]]
   * @param {string} [config.timezone]
   * @param {number} [config.startHour=9]
   * @param {number} [config.endHour=17]
   * @param {number} [config.slotInterval=30]
   * @param {number} [config.buffer=0]
   * @param {Array<string|number>} [config.blockedDates=[]]
   * @param {Object<string, Array<string>>} [config.blockedSlots={}]
   * @param {boolean} [config.pastSlotFiltering=true]
   * @param {string} [config.currency='$']
   * @param {string} [config.whatsapp='']
   */
  constructor(config = {}) {
    this.services = [];
    this.timezone = config.timezone && isValidTimezone(config.timezone)
      ? config.timezone
      : getUserTimezone();
    this.startHour = Number.isInteger(config.startHour) ? config.startHour : 9;
    this.endHour = Number.isInteger(config.endHour) ? config.endHour : 17;
    this.slotInterval = config.slotInterval || 30;
    this.buffer = config.buffer || 0;
    this.blockedDates = Array.isArray(config.blockedDates) ? [...config.blockedDates] : [];
    this.blockedSlots = config.blockedSlots ? { ...config.blockedSlots } : {};
    this.pastSlotFiltering = config.pastSlotFiltering !== false;
    this.currency = config.currency || '$';
    this.whatsapp = config.whatsapp || '';

    // Active state
    this.selectedServiceId = null;
    this.selectedDate = null;
    this.selectedSlot = null;
    this.clientInfo = { name: '', email: '', phone: '', notes: '' };

    if (config.services) {
      this.setServices(config.services);
    }
  }

  /**
   * Configures the service catalog.
   * @param {Array} services
   */
  setServices(services) {
    if (!Array.isArray(services)) {
      throw new TypeError('Services must be an array');
    }
    this.services = services.map((s, idx) => ({
      id: s.id || `srv-${idx + 1}`,
      title: s.title || `Service ${idx + 1}`,
      duration: parseInt(s.duration, 10) || 30,
      price: s.price !== undefined ? s.price : 0,
      currency: s.currency || this.currency,
      description: s.description || '',
      location: s.location || ''
    }));

    if (!this.selectedServiceId && this.services.length > 0) {
      this.selectedServiceId = this.services[0].id;
    }
  }

  getServices() {
    return [...this.services];
  }

  getService(serviceId) {
    return this.services.find(s => s.id === serviceId) || null;
  }

  getSelectedService() {
    return this.getService(this.selectedServiceId) || this.services[0] || null;
  }

  selectService(serviceId) {
    const service = this.getService(serviceId);
    if (!service) return false;
    this.selectedServiceId = serviceId;
    return true;
  }

  selectDate(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new Error('Date must be in YYYY-MM-DD format');
    }
    this.selectedDate = dateStr;
    this.selectedSlot = null;
  }

  selectSlot(timeStr) {
    this.selectedSlot = timeStr;
  }

  setClientInfo(info = {}) {
    this.clientInfo = {
      name: info.name ? String(info.name).trim() : '',
      email: info.email ? String(info.email).trim() : '',
      phone: info.phone ? String(info.phone).trim() : '',
      notes: info.notes ? String(info.notes).trim() : ''
    };
  }

  setTimezone(tz) {
    if (isValidTimezone(tz)) {
      this.timezone = tz;
      return true;
    }
    return false;
  }

  /**
   * Checks if a specific calendar date (YYYY-MM-DD) is blocked.
   * Supports specific dates ('2026-11-01') and days of week (0=Sunday, 6=Saturday).
   * @param {string} dateStr
   * @returns {boolean}
   */
  isDateBlocked(dateStr) {
    if (this.blockedDates.includes(dateStr)) return true;

    const [y, m, d] = dateStr.split('-').map(Number);
    // Use UTC for day of week to prevent local timezone shift
    const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return this.blockedDates.includes(dayOfWeek);
  }

  /**
   * Calculates all available slots for a given date.
   * @param {string} dateStr - 'YYYY-MM-DD'
   * @param {string} [serviceId] - defaults to selected service
   * @param {string} [tz] - defaults to instance timezone
   * @returns {Array<Object>}
   */
  getSlots(dateStr = this.selectedDate, serviceId = this.selectedServiceId, tz = this.timezone) {
    if (!dateStr) return [];
    const service = this.getService(serviceId) || this.getSelectedService();
    if (!service) return [];

    if (this.isDateBlocked(dateStr)) return [];

    const duration = service.duration;
    const interval = this.slotInterval || duration;
    const buffer = this.buffer || 0;
    const step = interval + buffer;

    const startMinute = this.startHour * 60;
    const endMinute = this.endHour * 60;
    const blockedForDate = this.blockedSlots[dateStr] || [];

    // Current time in target timezone for past slot filtering
    const now = new Date();
    const todayParts = getTimezoneParts(now, tz);
    const todayStr = `${todayParts.year}-${String(todayParts.month).padStart(2, '0')}-${String(todayParts.day).padStart(2, '0')}`;
    const isToday = dateStr === todayStr;
    const currentMinutes = todayParts.hour * 60 + todayParts.minute;

    // Past date check
    if (this.pastSlotFiltering && dateStr < todayStr) {
      return [];
    }

    const slots = [];

    for (let current = startMinute; current + duration <= endMinute; current += step) {
      const h = Math.floor(current / 60);
      const m = current % 60;
      const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

      // End time
      const endTotal = current + duration;
      const endH = Math.floor(endTotal / 60);
      const endM = endTotal % 60;
      const endTimeStr = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

      // Check blocked slots
      if (blockedForDate.includes(timeStr)) {
        continue;
      }

      // Past slot filtering if date is today
      if (this.pastSlotFiltering && isToday && current <= currentMinutes) {
        continue;
      }

      const utcStart = parseLocalToUtc(dateStr, timeStr, tz);
      const utcEnd = new Date(utcStart.getTime() + duration * 60000);

      slots.push({
        time: timeStr,
        endTime: endTimeStr,
        duration,
        available: true,
        utcStart,
        utcEnd,
        utcIsoStart: utcStart.toISOString(),
        utcIsoEnd: utcEnd.toISOString(),
        formattedLabel: formatSlotLabel(timeStr, duration)
      });
    }

    return slots;
  }

  /**
   * Verifies if a given date has at least one open slot.
   * @param {string} dateStr
   * @param {string} [serviceId]
   * @param {string} [tz]
   * @returns {boolean}
   */
  isDateAvailable(dateStr, serviceId = this.selectedServiceId, tz = this.timezone) {
    const slots = this.getSlots(dateStr, serviceId, tz);
    return slots.length > 0;
  }

  /**
   * Generates calendar days matrix for a month with availability status.
   * @param {number} year
   * @param {number} month - 1-indexed (1=January, 12=December)
   * @param {string} [serviceId]
   * @param {string} [tz]
   * @returns {Array<Object>}
   */
  getAvailableDatesInMonth(year, month, serviceId = this.selectedServiceId, tz = this.timezone) {
    const daysInMonth = new Date(year, month, 0).getDate();
    const result = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const available = this.isDateAvailable(dateStr, serviceId, tz);
      result.push({
        date: dateStr,
        day,
        available
      });
    }

    return result;
  }

  /**
   * Compiles the full booking summary object for submission and confirmation.
   * @returns {Object}
   */
  getBookingSummary() {
    const service = this.getSelectedService();
    if (!service || !this.selectedDate || !this.selectedSlot) {
      return null;
    }

    const slots = this.getSlots(this.selectedDate, service.id, this.timezone);
    const slotObj = slots.find(s => s.time === this.selectedSlot);

    const utcStart = slotObj ? slotObj.utcStart : parseLocalToUtc(this.selectedDate, this.selectedSlot, this.timezone);
    const utcEnd = slotObj ? slotObj.utcEnd : new Date(utcStart.getTime() + service.duration * 60000);

    return {
      service: { ...service },
      date: this.selectedDate,
      time: this.selectedSlot,
      endTime: slotObj ? slotObj.endTime : '',
      duration: service.duration,
      price: service.price,
      currency: service.currency || this.currency,
      formattedPrice: formatPrice(service.price, service.currency || this.currency),
      formattedDate: formatDate(utcStart, this.timezone),
      formattedTime: formatTime(utcStart, this.timezone),
      timezone: this.timezone,
      utcStart,
      utcEnd,
      utcIsoStart: utcStart.toISOString(),
      utcIsoEnd: utcEnd.toISOString(),
      client: { ...this.clientInfo }
    };
  }

  /**
   * Generates a 1-click Google Calendar URL adhering to RFC 3986 and ISO 8601 UTC.
   * @param {Object} [booking=this.getBookingSummary()]
   * @returns {string}
   */
  generateGoogleCalendarUrl(booking = this.getBookingSummary()) {
    if (!booking) return '';

    const title = booking.service.title;
    const startCompact = getCompactUtcIso(booking.utcStart);
    const endCompact = getCompactUtcIso(booking.utcEnd);
    const dates = `${startCompact}/${endCompact}`;

    let details = `Booking: ${booking.service.title} (${booking.duration} mins)\n` +
      `Price: ${booking.formattedPrice}\n` +
      `Client: ${booking.client.name || 'Guest'}`;
    if (booking.client.email) details += `\nEmail: ${booking.client.email}`;
    if (booking.client.phone) details += `\nPhone: ${booking.client.phone}`;
    if (booking.client.notes) details += `\nNotes: ${booking.client.notes}`;

    const location = booking.service.location || 'Convertix Studio / Online';

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates,
      details,
      location
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  /**
   * Generates an RFC 5545 compliant .ics string for the booking.
   * @param {Object} [booking=this.getBookingSummary()]
   * @returns {string}
   */
  generateIcs(booking = this.getBookingSummary()) {
    if (!booking) return '';

    let description = `Service: ${booking.service.title} (${booking.duration} mins)\n` +
      `Price: ${booking.formattedPrice}\n` +
      `Client: ${booking.client.name || 'Guest'}`;
    if (booking.client.email) description += `\nEmail: ${booking.client.email}`;
    if (booking.client.phone) description += `\nPhone: ${booking.client.phone}`;
    if (booking.client.notes) description += `\nNotes: ${booking.client.notes}`;

    return createIcsContent({
      summary: booking.service.title,
      description,
      location: booking.service.location || 'Online',
      startDate: booking.utcStart,
      endDate: booking.utcEnd
    });
  }

  /**
   * Generates an E.164 sanitized WhatsApp confirmation deep link.
   * @param {Object} [booking=this.getBookingSummary()]
   * @param {string} [phone=this.whatsapp]
   * @returns {string}
   */
  generateWhatsAppUrl(booking = this.getBookingSummary(), phone = this.whatsapp) {
    const cleanPhone = sanitizePhone(phone);
    if (!booking) return '';

    const lines = [
      '*New Booking Request*',
      `• *Service*: ${booking.service.title} (${booking.duration} mins)`,
      `• *Date*: ${booking.formattedDate}`,
      `• *Time*: ${booking.time} (${booking.timezone})`,
      `• *Price*: ${booking.formattedPrice}`,
      `• *Name*: ${booking.client.name || 'Client'}`
    ];

    if (booking.client.email) lines.push(`• *Email*: ${booking.client.email}`);
    if (booking.client.phone) lines.push(`• *Phone*: ${booking.client.phone}`);
    if (booking.client.notes) lines.push(`• *Notes*: ${booking.client.notes}`);

    const message = lines.join('\n');
    const encoded = encodeURIComponent(message);

    if (cleanPhone) {
      return `https://wa.me/${cleanPhone}?text=${encoded}`;
    }
    return `https://api.whatsapp.com/send?text=${encoded}`;
  }
}

// --- src/book/element.js ---

/**
 * OpenBook Custom Web Component (<open-book>)
 * Drop-in, zero-dependency booking widget with Shadow/Light DOM,
 * CSS custom properties theming, and full interactive scheduling workflow.
 */





class OpenBookElement extends (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) {
  static get observedAttributes() {
    return [
      'services',
      'selected-service',
      'selected-date',
      'selected-slot',
      'timezone',
      'start-hour',
      'end-hour',
      'slot-interval',
      'buffer',
      'currency',
      'whatsapp',
      'render-mode',
      'light-dom'
    ];
  }

  constructor() {
    super();
    this.core = new OpenBookCore();
    this._step = 1; // 1: Service, 2: Date & Slot, 3: Details, 4: Confirmed
    this._currentMonth = new Date().getMonth() + 1;
    this._currentYear = new Date().getFullYear();
    this._submittedData = null;

    const isLightDom = this.hasAttribute('light-dom') || this.getAttribute('render-mode') === 'light';
    this.root = isLightDom ? this : this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this._syncFromAttributes();
    this.render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    this._syncAttribute(name, newValue);
    if (this.isConnected) {
      this.render();
    }
  }

  _syncFromAttributes() {
    for (const attr of OpenBookElement.observedAttributes) {
      if (this.hasAttribute(attr)) {
        this._syncAttribute(attr, this.getAttribute(attr));
      }
    }
  }

  _syncAttribute(name, value) {
    if (!value && value !== '0') return;

    switch (name) {
      case 'services':
        try {
          const parsed = typeof value === 'string' ? JSON.parse(value) : value;
          this.core.setServices(parsed);
        } catch (_) {}
        break;
      case 'selected-service':
        this.core.selectService(value);
        break;
      case 'selected-date':
        try {
          this.core.selectDate(value);
          const [y, m] = value.split('-').map(Number);
          this._currentYear = y;
          this._currentMonth = m;
        } catch (_) {}
        break;
      case 'selected-slot':
        this.core.selectSlot(value);
        break;
      case 'timezone':
        this.core.setTimezone(value);
        break;
      case 'start-hour':
        this.core.startHour = parseInt(value, 10);
        break;
      case 'end-hour':
        this.core.endHour = parseInt(value, 10);
        break;
      case 'slot-interval':
        this.core.slotInterval = parseInt(value, 10);
        break;
      case 'buffer':
        this.core.buffer = parseInt(value, 10);
        break;
      case 'currency':
        this.core.currency = value;
        break;
      case 'whatsapp':
        this.core.whatsapp = value;
        break;
    }
  }

  // --- Public Methods ---

  setServices(services) {
    this.core.setServices(services);
    this.render();
  }

  getServices() {
    return this.core.getServices();
  }

  selectService(serviceId) {
    if (this.core.selectService(serviceId)) {
      this.dispatchEvent(new CustomEvent('open-book:service-change', {
        bubbles: true,
        composed: true,
        detail: { service: this.core.getSelectedService() }
      }));
      this.render();
      return true;
    }
    return false;
  }

  selectDate(dateStr) {
    this.core.selectDate(dateStr);
    this.render();
  }

  selectSlot(timeStr) {
    this.core.selectSlot(timeStr);
    this.dispatchEvent(new CustomEvent('open-book:slot-change', {
      bubbles: true,
      composed: true,
      detail: {
        date: this.core.selectedDate,
        slot: timeStr,
        summary: this.core.getBookingSummary()
      }
    }));
    this.render();
  }

  getSlots(dateStr) {
    return this.core.getSlots(dateStr);
  }

  getBookingSummary() {
    return this.core.getBookingSummary();
  }

  generateGoogleCalendarUrl() {
    return this.core.generateGoogleCalendarUrl();
  }

  generateIcs() {
    return this.core.generateIcs();
  }

  downloadIcs(filename = 'appointment.ics') {
    const icsContent = this.generateIcs();
    if (!icsContent) return false;
    return downloadIcsFile(filename, icsContent);
  }

  generateWhatsAppUrl(phone) {
    return this.core.generateWhatsAppUrl(undefined, phone);
  }

  submitBooking(clientInfo) {
    if (clientInfo) {
      this.core.setClientInfo(clientInfo);
    }
    const summary = this.core.getBookingSummary();
    if (!summary) return false;

    this._submittedData = summary;
    this._step = 4; // Move to confirmation step

    this.dispatchEvent(new CustomEvent('open-book:submit', {
      bubbles: true,
      composed: true,
      detail: summary
    }));

    this.render();
    return true;
  }

  reset() {
    this._step = 1;
    this._submittedData = null;
    this.core.selectedDate = null;
    this.core.selectedSlot = null;
    this.core.clientInfo = { name: '', email: '', phone: '', notes: '' };
    this.render();
  }

  // --- Rendering & Visual Layout ---

  _getStyles() {
    return `
      :host {
        display: block;
        box-sizing: border-box;
        font-family: var(--open-book-font, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
        color: var(--open-book-text, #f1f5f9);
        --primary: var(--open-book-primary, #6366f1);
        --primary-glow: var(--open-book-glow, rgba(99, 102, 241, 0.25));
        --surface: var(--open-book-surface, #0b1120);
        --surface-card: var(--open-book-card, rgba(30, 41, 59, 0.7));
        --border: var(--open-book-border, rgba(255, 255, 255, 0.1));
        --text-muted: var(--open-book-muted, #94a3b8);
        --radius: var(--open-book-radius, 1rem);
      }
      *, *::before, *::after { box-sizing: inherit; }
      .book-container {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 1.5rem;
        max-width: 680px;
        margin: 0 auto;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
      }
      .book-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 1.5rem;
        border-bottom: 1px solid var(--border);
        padding-bottom: 1rem;
      }
      .book-title {
        font-size: 1.25rem;
        font-weight: 700;
        margin: 0;
        color: #fff;
      }
      .book-steps {
        display: flex;
        gap: 0.5rem;
      }
      .step-dot {
        width: 8px;
        height: 8px;
        border-radius: 9999px;
        background: var(--border);
        transition: background 0.2s;
      }
      .step-dot.active {
        background: var(--primary);
        box-shadow: 0 0 8px var(--primary-glow);
      }
      .service-list {
        display: grid;
        gap: 0.75rem;
      }
      .service-card {
        background: var(--surface-card);
        border: 1px solid var(--border);
        border-radius: 0.75rem;
        padding: 1rem;
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
        transition: all 0.2s;
      }
      .service-card:hover {
        border-color: var(--primary);
        transform: translateY(-1px);
      }
      .service-card.selected {
        border-color: var(--primary);
        background: rgba(99, 102, 241, 0.12);
        box-shadow: 0 0 12px var(--primary-glow);
      }
      .service-title { font-weight: 600; font-size: 1rem; margin-bottom: 0.25rem; color: #fff; }
      .service-desc { font-size: 0.85rem; color: var(--text-muted); }
      .service-meta { text-align: right; }
      .service-price { font-weight: 700; font-size: 1.1rem; color: #34d399; }
      .service-duration { font-size: 0.75rem; color: var(--text-muted); }

      /* Calendar & Slots */
      .cal-section {
        display: grid;
        grid-template-columns: 1fr;
        gap: 1.5rem;
      }
      @media (min-width: 600px) {
        .cal-section { grid-template-columns: 1.2fr 1fr; }
      }
      .cal-nav {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
      }
      .cal-nav-btn {
        background: var(--surface-card);
        border: 1px solid var(--border);
        color: #fff;
        border-radius: 0.5rem;
        width: 32px;
        height: 32px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .cal-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 0.35rem;
        text-align: center;
      }
      .cal-header {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--text-muted);
        padding-bottom: 0.5rem;
      }
      .cal-day {
        aspect-ratio: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 0.5rem;
        font-size: 0.85rem;
        cursor: pointer;
        border: 1px solid transparent;
        background: transparent;
        color: #fff;
      }
      .cal-day:hover:not(.disabled) {
        background: var(--surface-card);
        border-color: var(--border);
      }
      .cal-day.selected {
        background: var(--primary) !important;
        color: #fff;
        font-weight: 700;
        box-shadow: 0 0 10px var(--primary-glow);
      }
      .cal-day.disabled {
        opacity: 0.25;
        cursor: not-allowed;
      }

      /* Slots */
      .slot-list {
        max-height: 260px;
        overflow-y: auto;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
        gap: 0.5rem;
        padding-right: 0.25rem;
      }
      .slot-btn {
        background: var(--surface-card);
        border: 1px solid var(--border);
        color: #fff;
        padding: 0.5rem;
        border-radius: 0.5rem;
        font-size: 0.85rem;
        cursor: pointer;
        transition: all 0.15s;
        text-align: center;
      }
      .slot-btn:hover {
        border-color: var(--primary);
      }
      .slot-btn.selected {
        background: var(--primary);
        border-color: var(--primary);
        box-shadow: 0 0 8px var(--primary-glow);
        font-weight: 600;
      }

      /* Client Form */
      .form-group { margin-bottom: 1rem; }
      .form-label { display: block; font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.35rem; }
      .form-input {
        width: 100%;
        background: var(--surface-card);
        border: 1px solid var(--border);
        border-radius: 0.5rem;
        padding: 0.65rem 0.85rem;
        color: #fff;
        font-size: 0.9rem;
      }
      .form-input:focus {
        outline: none;
        border-color: var(--primary);
        box-shadow: 0 0 8px var(--primary-glow);
      }

      /* Actions */
      .btn-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 1.5rem;
        border-top: 1px solid var(--border);
        padding-top: 1rem;
      }
      .btn {
        padding: 0.65rem 1.25rem;
        border-radius: 0.5rem;
        font-size: 0.9rem;
        font-weight: 600;
        cursor: pointer;
        border: none;
        transition: all 0.2s;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
      }
      .btn-primary {
        background: var(--primary);
        color: #fff;
      }
      .btn-primary:hover { opacity: 0.9; transform: translateY(-1px); }
      .btn-secondary {
        background: var(--surface-card);
        border: 1px solid var(--border);
        color: #fff;
      }
      .btn-secondary:hover { background: rgba(255, 255, 255, 0.1); }
      .btn-success { background: #10b981; color: #fff; }

      /* Confirmation Screen */
      .confirmed-card {
        text-align: center;
        padding: 1.5rem 0;
      }
      .confirm-icon {
        width: 56px;
        height: 56px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.2);
        color: #10b981;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.75rem;
        margin: 0 auto 1rem;
      }
      .summary-box {
        background: var(--surface-card);
        border: 1px solid var(--border);
        border-radius: 0.75rem;
        padding: 1rem;
        margin: 1.5rem 0;
        text-align: left;
      }
      .summary-item {
        display: flex;
        justify-content: space-between;
        padding: 0.35rem 0;
        font-size: 0.9rem;
        border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      }
      .summary-item:last-child { border-bottom: none; }
      .action-stack {
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
      }
      @media (min-width: 500px) {
        .action-stack { flex-direction: row; justify-content: center; }
      }
    `;
  }

  render() {
    if (!this.root) return;

    let contentHtml = '';
    const step = this._step;

    if (step === 1) {
      contentHtml = this._renderStep1Services();
    } else if (step === 2) {
      contentHtml = this._renderStep2DateTime();
    } else if (step === 3) {
      contentHtml = this._renderStep3ClientInfo();
    } else if (step === 4) {
      contentHtml = this._renderStep4Confirmed();
    }

    const wrapper = `
      <style>${this._getStyles()}</style>
      <div class="book-container">
        <div class="book-header">
          <h3 class="book-title">${this._getHeaderTitle()}</h3>
          <div class="book-steps">
            <span class="step-dot ${step >= 1 ? 'active' : ''}"></span>
            <span class="step-dot ${step >= 2 ? 'active' : ''}"></span>
            <span class="step-dot ${step >= 3 ? 'active' : ''}"></span>
            <span class="step-dot ${step >= 4 ? 'active' : ''}"></span>
          </div>
        </div>
        ${contentHtml}
      </div>
    `;

    this.root.innerHTML = wrapper;
    this._attachEventListeners();
  }

  _getHeaderTitle() {
    switch (this._step) {
      case 1: return 'Select Service';
      case 2: return 'Select Date & Time';
      case 3: return 'Your Details';
      case 4: return 'Booking Confirmed';
      default: return 'Book Appointment';
    }
  }

  _renderStep1Services() {
    const services = this.core.getServices();
    const selectedId = this.core.selectedServiceId;

    if (services.length === 0) {
      return `<div style="text-align: center; color: var(--text-muted); padding: 2rem;">No services available.</div>`;
    }

    return `
      <div class="service-list">
        ${services.map(s => `
          <div class="service-card ${s.id === selectedId ? 'selected' : ''}" data-service-id="${s.id}">
            <div>
              <div class="service-title">${s.title}</div>
              <div class="service-desc">${s.description}</div>
            </div>
            <div class="service-meta">
              <div class="service-price">${formatPrice(s.price, s.currency)}</div>
              <div class="service-duration">${s.duration} mins</div>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="btn-row">
        <div></div>
        <button class="btn btn-primary" id="btn-to-step-2">Continue &rarr;</button>
      </div>
    `;
  }

  _renderStep2DateTime() {
    const selectedService = this.core.getSelectedService();
    const dateStr = this.core.selectedDate;
    const selectedSlot = this.core.selectedSlot;

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const monthLabel = `${monthNames[this._currentMonth - 1]} ${this._currentYear}`;

    const dates = this.core.getAvailableDatesInMonth(this._currentYear, this._currentMonth);
    const firstDayIndex = new Date(this._currentYear, this._currentMonth - 1, 1).getDay();

    const slots = dateStr ? this.core.getSlots(dateStr) : [];

    return `
      <div class="cal-section">
        <div>
          <div class="cal-nav">
            <button class="cal-nav-btn" id="btn-prev-month">&larr;</button>
            <strong style="color: #fff;">${monthLabel}</strong>
            <button class="cal-nav-btn" id="btn-next-month">&rarr;</button>
          </div>
          <div class="cal-grid">
            <span class="cal-header">Su</span>
            <span class="cal-header">Mo</span>
            <span class="cal-header">Tu</span>
            <span class="cal-header">We</span>
            <span class="cal-header">Th</span>
            <span class="cal-header">Fr</span>
            <span class="cal-header">Sa</span>
            ${Array.from({ length: firstDayIndex }).map(() => `<span></span>`).join('')}
            ${dates.map(d => `
              <button
                class="cal-day ${d.date === dateStr ? 'selected' : ''} ${!d.available ? 'disabled' : ''}"
                data-date="${d.date}"
                ${!d.available ? 'disabled' : ''}>
                ${d.day}
              </button>
            `).join('')}
          </div>
          <div style="margin-top: 0.75rem; font-size: 0.75rem; color: var(--text-muted); text-align: center;">
            Timezone: ${this.core.timezone}
          </div>
        </div>
        <div>
          <div style="font-weight: 600; margin-bottom: 0.75rem; font-size: 0.95rem; color: #fff;">
            ${dateStr ? `Slots for ${dateStr}` : 'Select a date'}
          </div>
          ${dateStr ? `
            ${slots.length > 0 ? `
              <div class="slot-list">
                ${slots.map(slot => `
                  <button class="slot-btn ${slot.time === selectedSlot ? 'selected' : ''}" data-slot="${slot.time}">
                    ${slot.time}
                  </button>
                `).join('')}
              </div>
            ` : `<div style="color: var(--text-muted); font-size: 0.85rem; padding: 1rem 0;">No slots available on this date.</div>`}
          ` : `<div style="color: var(--text-muted); font-size: 0.85rem; padding: 1rem 0;">Please choose a date from the calendar.</div>`}
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-secondary" id="btn-back-to-1">&larr; Back</button>
        <button class="btn btn-primary" id="btn-to-step-3" ${!selectedSlot ? 'disabled' : ''}>
          Continue &rarr;
        </button>
      </div>
    `;
  }

  _renderStep3ClientInfo() {
    const summary = this.core.getBookingSummary();
    const info = this.core.clientInfo;

    return `
      ${summary ? `
        <div style="background: rgba(99, 102, 241, 0.1); border: 1px solid rgba(99, 102, 241, 0.3); border-radius: 0.5rem; padding: 0.75rem 1rem; margin-bottom: 1.25rem; font-size: 0.85rem;">
          📅 <strong>${summary.service.title}</strong> on <strong>${summary.date}</strong> at <strong>${summary.time}</strong> (${summary.formattedPrice})
        </div>
      ` : ''}
      <form id="client-form">
        <div class="form-group">
          <label class="form-label">Full Name *</label>
          <input type="text" class="form-input" id="client-name" required value="${info.name}" placeholder="e.g. John Doe">
        </div>
        <div class="form-group">
          <label class="form-label">Email Address *</label>
          <input type="email" class="form-input" id="client-email" required value="${info.email}" placeholder="john@example.com">
        </div>
        <div class="form-group">
          <label class="form-label">Phone Number (WhatsApp optional)</label>
          <input type="tel" class="form-input" id="client-phone" value="${info.phone}" placeholder="+1 234 567 8900">
        </div>
        <div class="form-group">
          <label class="form-label">Special Requests / Notes</label>
          <input type="text" class="form-input" id="client-notes" value="${info.notes}" placeholder="Any details for the appointment">
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-secondary" id="btn-back-to-2">&larr; Back</button>
          <button type="submit" class="btn btn-success" id="btn-submit-booking">Confirm Booking &check;</button>
        </div>
      </form>
    `;
  }

  _renderStep4Confirmed() {
    const data = this._submittedData || this.core.getBookingSummary();
    if (!data) return `<div>Booking confirmed.</div>`;

    const gcalUrl = this.core.generateGoogleCalendarUrl(data);
    const waUrl = this.core.generateWhatsAppUrl(data);

    return `
      <div class="confirmed-card">
        <div class="confirm-icon">&check;</div>
        <h4 style="margin: 0; font-size: 1.25rem; color: #fff;">Appointment Confirmed!</h4>
        <p style="color: var(--text-muted); font-size: 0.85rem; margin: 0.5rem 0 1.5rem;">
          Your appointment details are saved. Add to your calendar or connect on WhatsApp.
        </p>

        <div class="summary-box">
          <div class="summary-item">
            <span style="color: var(--text-muted);">Service</span>
            <strong>${data.service.title}</strong>
          </div>
          <div class="summary-item">
            <span style="color: var(--text-muted);">Date & Time</span>
            <strong>${data.formattedDate} at ${data.time}</strong>
          </div>
          <div class="summary-item">
            <span style="color: var(--text-muted);">Duration</span>
            <strong>${data.duration} mins</strong>
          </div>
          <div class="summary-item">
            <span style="color: var(--text-muted);">Price</span>
            <strong style="color: #34d399;">${data.formattedPrice}</strong>
          </div>
          <div class="summary-item">
            <span style="color: var(--text-muted);">Client</span>
            <strong>${data.client.name || 'Guest'} (${data.client.email || ''})</strong>
          </div>
        </div>

        <div class="action-stack">
          ${gcalUrl ? `
            <a href="${gcalUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
              📅 Google Calendar
            </a>
          ` : ''}
          <button class="btn btn-secondary" id="btn-download-ics">
            📥 Download .ics
          </button>
          ${waUrl ? `
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-success">
              💬 WhatsApp Confirmation
            </a>
          ` : ''}
        </div>

        <div style="margin-top: 1.5rem;">
          <button class="btn btn-secondary" id="btn-book-another" style="font-size: 0.8rem; padding: 0.4rem 0.8rem;">
            Book Another Appointment
          </button>
        </div>
      </div>
    `;
  }

  _attachEventListeners() {
    const root = this.root;

    // Step 1: Services
    root.querySelectorAll('.service-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-service-id');
        this.selectService(id);
      });
    });

    const btnToStep2 = root.querySelector('#btn-to-step-2');
    if (btnToStep2) {
      btnToStep2.addEventListener('click', () => {
        this._step = 2;
        // Default to first available date if none selected
        if (!this.core.selectedDate) {
          const dates = this.core.getAvailableDatesInMonth(this._currentYear, this._currentMonth);
          const firstAvail = dates.find(d => d.available);
          if (firstAvail) {
            this.core.selectDate(firstAvail.date);
          }
        }
        this.render();
      });
    }

    // Step 2: Calendar & Slots
    const prevMonthBtn = root.querySelector('#btn-prev-month');
    if (prevMonthBtn) {
      prevMonthBtn.addEventListener('click', () => {
        this._currentMonth -= 1;
        if (this._currentMonth < 1) {
          this._currentMonth = 12;
          this._currentYear -= 1;
        }
        this.render();
      });
    }

    const nextMonthBtn = root.querySelector('#btn-next-month');
    if (nextMonthBtn) {
      nextMonthBtn.addEventListener('click', () => {
        this._currentMonth += 1;
        if (this._currentMonth > 12) {
          this._currentMonth = 1;
          this._currentYear += 1;
        }
        this.render();
      });
    }

    root.querySelectorAll('.cal-day:not(.disabled)').forEach(dayBtn => {
      dayBtn.addEventListener('click', () => {
        const dateStr = dayBtn.getAttribute('data-date');
        this.selectDate(dateStr);
      });
    });

    root.querySelectorAll('.slot-btn').forEach(slotBtn => {
      slotBtn.addEventListener('click', () => {
        const slot = slotBtn.getAttribute('data-slot');
        this.selectSlot(slot);
      });
    });

    const btnBackTo1 = root.querySelector('#btn-back-to-1');
    if (btnBackTo1) {
      btnBackTo1.addEventListener('click', () => {
        this._step = 1;
        this.render();
      });
    }

    const btnToStep3 = root.querySelector('#btn-to-step-3');
    if (btnToStep3) {
      btnToStep3.addEventListener('click', () => {
        if (this.core.selectedSlot) {
          this._step = 3;
          this.render();
        }
      });
    }

    // Step 3: Client Form
    const btnBackTo2 = root.querySelector('#btn-back-to-2');
    if (btnBackTo2) {
      btnBackTo2.addEventListener('click', () => {
        this._step = 2;
        this.render();
      });
    }

    const clientForm = root.querySelector('#client-form');
    if (clientForm) {
      clientForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = root.querySelector('#client-name')?.value || '';
        const email = root.querySelector('#client-email')?.value || '';
        const phone = root.querySelector('#client-phone')?.value || '';
        const notes = root.querySelector('#client-notes')?.value || '';

        this.submitBooking({ name, email, phone, notes });
      });
    }

    // Step 4: Confirmed
    const btnDownloadIcs = root.querySelector('#btn-download-ics');
    if (btnDownloadIcs) {
      btnDownloadIcs.addEventListener('click', () => {
        this.downloadIcs();
      });
    }

    const btnBookAnother = root.querySelector('#btn-book-another');
    if (btnBookAnother) {
      btnBookAnother.addEventListener('click', () => {
        this.reset();
      });
    }
  }
}

// Auto-registration
if (typeof customElements !== 'undefined' && !customElements.get('open-book')) {
  customElements.define('open-book', OpenBookElement);
}

  return {
    OpenBook: OpenBookElement,
    OpenBookElement: OpenBookElement,
    OpenBookCore: OpenBookCore,
    formatPrice: formatPrice,
    sanitizePhone: sanitizePhone,
    getUserTimezone: getUserTimezone,
    isValidTimezone: isValidTimezone,
    getTimezoneParts: getTimezoneParts,
    parseLocalToUtc: parseLocalToUtc,
    getTimezoneOffsetMinutes: getTimezoneOffsetMinutes,
    getCompactUtcIso: getCompactUtcIso,
    formatSlotLabel: formatSlotLabel,
    formatDate: formatDate,
    generateIcs: generateIcs,
    escapeIcsText: escapeIcsText,
    foldIcsLine: foldIcsLine,
    getUtf8ByteLength: getUtf8ByteLength,
    generateUid: generateUid,
    downloadIcsFile: downloadIcsFile
  };
}));
