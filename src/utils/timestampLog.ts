import moment from 'moment-timezone';
import { I18nError } from './errors';

/** A unit a timestamp value can be expressed in. */
export type TimestampUnit = 'second' | 'millis' | 'micros' | 'nanos';

/** Unit selected in the timestamp-to-date form; `auto` detects it. */
export type TimestampUnitChoice = 'auto' | TimestampUnit;

/** Units accepted when formatting a date back into a timestamp. */
export type TimestampOutputUnit = 'second' | 'millis';

export type TimestampConversionKind = 'timestampToDate' | 'dateToTimestamp';

export const DATE_TIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';

export const TIMESTAMP_LOG_STORAGE_KEY = 'vyckey.timestamp.log';

export const TIMESTAMP_LOG_LIMIT = 50;

/** A conversion request, i.e. everything needed to run it again. */
export interface TimestampConversionRequest {
  kind: TimestampConversionKind;
  input: string;
  unit: TimestampUnitChoice;
  timezone: string;
}

/** A resolved conversion, stored in the log so replay is exact. */
export interface TimestampConversion {
  kind: TimestampConversionKind;
  input: string;
  unit: TimestampUnit;
  timezone: string;
}

/** One stored conversion; `output` is cached so the log renders instantly. */
export interface TimestampLogEntry extends TimestampConversion {
  id: string;
  output: string;
  /** Epoch milliseconds of the last successful run. */
  createdAt: number;
}

export function isTimestampUnit(value: unknown): value is TimestampUnit {
  return (
    value === 'second' ||
    value === 'millis' ||
    value === 'micros' ||
    value === 'nanos'
  );
}

export function isConversionKind(
  value: unknown
): value is TimestampConversionKind {
  return value === 'timestampToDate' || value === 'dateToTimestamp';
}

function assertTimezone(timezone: string) {
  if (!moment.tz.zone(timezone)) {
    throw new I18nError('timestamp.invalidTimezone', { timezone });
  }
}

/**
 * Guess the unit of a numeric timestamp from its digit count:
 * 10–11 digits are seconds, 12–14 milliseconds, 15–17 microseconds and
 * 18+ nanoseconds. Sign and leading zeros are ignored.
 */
export function detectTimestampUnit(input: string): TimestampUnit | null {
  const trimmed = input.trim();

  if (!/^[+-]?\d+$/.test(trimmed)) {
    return null;
  }

  const digits = trimmed.replace(/^[+-]/, '').length;

  if (digits <= 11) {
    return 'second';
  }
  if (digits <= 14) {
    return 'millis';
  }
  if (digits <= 17) {
    return 'micros';
  }
  return 'nanos';
}

/** Resolve an explicit or auto-detected unit; auto falls back to millis. */
export function resolveTimestampUnit(
  input: string,
  unit: TimestampUnitChoice
): TimestampUnit {
  return unit === 'auto' ? (detectTimestampUnit(input) ?? 'millis') : unit;
}

function toMilliseconds(value: number, unit: TimestampUnit): number {
  switch (unit) {
    case 'second':
      return value * 1000;
    case 'micros':
      return value / 1000;
    case 'nanos':
      return value / 1_000_000;
    case 'millis':
    default:
      return value;
  }
}

/** Convert a timestamp in any unit to a `YYYY-MM-DD HH:mm:ss` string. */
export function timestampToDateTime(
  input: string,
  unit: TimestampUnitChoice,
  timezone: string
): string {
  const trimmed = input.trim();
  const numeric = Number(trimmed);

  if (!trimmed || !Number.isFinite(numeric)) {
    throw new I18nError('timestamp.invalidTimestamp');
  }

  assertTimezone(timezone);

  const resolved = unit === 'auto' ? detectTimestampUnit(trimmed) : unit;

  if (!resolved) {
    throw new I18nError('timestamp.invalidTimestamp');
  }

  const date = moment.tz(toMilliseconds(numeric, resolved), timezone);

  if (!date.isValid()) {
    throw new I18nError('timestamp.invalidTimestamp');
  }

  return date.format(DATE_TIME_FORMAT);
}

const RELATIVE_UNITS: Record<string, moment.unitOfTime.DurationConstructor> = {
  s: 'seconds',
  sec: 'seconds',
  secs: 'seconds',
  second: 'seconds',
  seconds: 'seconds',
  m: 'minutes',
  min: 'minutes',
  mins: 'minutes',
  minute: 'minutes',
  minutes: 'minutes',
  h: 'hours',
  hr: 'hours',
  hrs: 'hours',
  hour: 'hours',
  hours: 'hours',
  d: 'days',
  day: 'days',
  days: 'days',
  w: 'weeks',
  week: 'weeks',
  weeks: 'weeks',
  mo: 'months',
  month: 'months',
  months: 'months',
  y: 'years',
  yr: 'years',
  yrs: 'years',
  year: 'years',
  years: 'years',
  秒: 'seconds',
  分钟: 'minutes',
  分: 'minutes',
  小时: 'hours',
  时: 'hours',
  天: 'days',
  日: 'days',
  周: 'weeks',
  星期: 'weeks',
  月: 'months',
  年: 'years',
};

const CHINESE_UNIT = '(秒|分钟|分|小时|时|天|日|周|星期|月|年)';

const CHINESE_RELATIVE = new RegExp(
  `^(\\d+(?:\\.\\d+)?)\\s*${CHINESE_UNIT}\\s*(前|以前|之前|后|以后|之后)$`
);

const CHINESE_SIGNED_RELATIVE = new RegExp(
  `^([+-])\\s*(\\d+(?:\\.\\d+)?)\\s*${CHINESE_UNIT}$`
);

const ENGLISH_RELATIVE =
  /^(in\s+)?([+-]?\d+(?:\.\d+)?)\s*([a-z]+)(?:\s+(ago|before|later|after|from now))?$/;

function addRelative(
  base: moment.Moment,
  amountText: string,
  unitText: string,
  sign: 1 | -1
): moment.Moment | null {
  const unit = RELATIVE_UNITS[unitText.toLowerCase()];
  const amount = Number(amountText);

  if (!unit || !Number.isFinite(amount)) {
    return null;
  }

  return base.clone().add(sign * amount, unit);
}

/**
 * Parse relative expressions such as `now`, `in 2 hours`, `3 days ago`,
 * `+1d`, `-30m`, `3天前` and `2小时后`. Returns null when the text is not a
 * relative expression.
 */
export function parseRelativeTime(
  input: string,
  base: moment.Moment = moment()
): moment.Moment | null {
  const text = input.trim().toLowerCase();

  if (!text) {
    return null;
  }

  if (text === 'now' || text === '现在' || text === '当前') {
    return base.clone();
  }

  const chinese = CHINESE_RELATIVE.exec(text);
  if (chinese) {
    const sign = /前|以前|之前/.test(chinese[3]) ? -1 : 1;
    return addRelative(base, chinese[1], chinese[2], sign);
  }

  const chineseSigned = CHINESE_SIGNED_RELATIVE.exec(text);
  if (chineseSigned) {
    return addRelative(
      base,
      chineseSigned[2],
      chineseSigned[3],
      chineseSigned[1] === '-' ? -1 : 1
    );
  }

  const english = ENGLISH_RELATIVE.exec(text);
  if (english) {
    const [, prefix, amountText, unitText, suffix] = english;
    const hasSign = amountText.startsWith('+') || amountText.startsWith('-');

    // A bare "3 days" is ambiguous; require "in", "ago" or an explicit sign.
    if (!prefix && !suffix && !hasSign) {
      return null;
    }

    let sign: 1 | -1 = amountText.startsWith('-') ? -1 : 1;
    if (suffix === 'ago' || suffix === 'before') {
      sign = -1;
    }

    return addRelative(base, amountText.replace(/^[+-]/, ''), unitText, sign);
  }

  return null;
}

/**
 * Parse the date/time input: relative expressions, ISO 8601 (with or without
 * an offset), `YYYY-MM-DD HH:mm:ss`, `YYYY-MM-DD` and RFC 2822.
 */
export function parseDateTimeInput(
  input: string,
  timezone: string,
  base: moment.Moment = moment()
): moment.Moment {
  const trimmed = input.trim();

  if (!trimmed) {
    throw new I18nError('timestamp.invalidDate');
  }

  assertTimezone(timezone);

  const relative = parseRelativeTime(trimmed, base);
  if (relative) {
    return relative.tz(timezone);
  }

  const date = moment.tz(trimmed, timezone);

  if (!date.isValid()) {
    throw new I18nError('timestamp.invalidDate');
  }

  return date;
}

/** Convert a date/time input to a timestamp string. */
export function dateTimeToTimestamp(
  input: string,
  unit: TimestampOutputUnit,
  timezone: string,
  base: moment.Moment = moment()
): string {
  const milliseconds = parseDateTimeInput(input, timezone, base).valueOf();

  return String(
    unit === 'second' ? Math.floor(milliseconds / 1000) : milliseconds
  );
}

/** Run a conversion and return the formatted result. */
export function runConversion(conversion: TimestampConversionRequest): string {
  if (conversion.kind === 'timestampToDate') {
    return timestampToDateTime(
      conversion.input,
      conversion.unit,
      conversion.timezone
    );
  }

  return dateTimeToTimestamp(
    conversion.input,
    conversion.unit === 'second' ? 'second' : 'millis',
    conversion.timezone
  );
}

export function createLogId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Prepend a new entry, dropping an older entry with the same parameters so the
 * log stays a short "recent conversions" list instead of a duplicate pile.
 */
export function addLogEntry(
  entries: TimestampLogEntry[],
  entry: TimestampLogEntry
): TimestampLogEntry[] {
  const deduped = entries.filter(
    existing =>
      existing.kind !== entry.kind ||
      existing.input !== entry.input ||
      existing.unit !== entry.unit ||
      existing.timezone !== entry.timezone
  );

  return [entry, ...deduped].slice(0, TIMESTAMP_LOG_LIMIT);
}

function isLogEntry(value: unknown): value is TimestampLogEntry {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const entry = value as Partial<TimestampLogEntry>;

  return (
    typeof entry.id === 'string' &&
    isConversionKind(entry.kind) &&
    typeof entry.input === 'string' &&
    isTimestampUnit(entry.unit) &&
    typeof entry.timezone === 'string' &&
    typeof entry.output === 'string' &&
    typeof entry.createdAt === 'number' &&
    Number.isFinite(entry.createdAt)
  );
}

/** Read the log from localStorage, ignoring anything malformed. */
export function loadLogEntries(): TimestampLogEntry[] {
  try {
    const raw = window.localStorage.getItem(TIMESTAMP_LOG_STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isLogEntry).slice(0, TIMESTAMP_LOG_LIMIT);
  } catch {
    return [];
  }
}

export function saveLogEntries(entries: TimestampLogEntry[]) {
  try {
    window.localStorage.setItem(
      TIMESTAMP_LOG_STORAGE_KEY,
      JSON.stringify(entries.slice(0, TIMESTAMP_LOG_LIMIT))
    );
  } catch {
    // Storage can be unavailable (private mode, quota); the log is optional.
  }
}
