import { beforeEach, describe, expect, it } from 'vitest';
import moment from 'moment-timezone';
import { I18nError } from './errors';
import {
  addLogEntry,
  createLogId,
  dateTimeToTimestamp,
  detectTimestampUnit,
  loadLogEntries,
  parseRelativeTime,
  saveLogEntries,
  timestampToDateTime,
  TIMESTAMP_LOG_LIMIT,
  TIMESTAMP_LOG_STORAGE_KEY,
  type TimestampLogEntry,
} from './timestampLog';

function makeEntry(
  overrides: Partial<TimestampLogEntry> = {}
): TimestampLogEntry {
  return {
    id: 'entry-1',
    kind: 'timestampToDate',
    input: '1700000000000',
    unit: 'millis',
    timezone: 'Asia/Shanghai',
    output: '2023-11-15 06:13:20',
    createdAt: 1700000000000,
    ...overrides,
  };
}

describe('timestampToDateTime', () => {
  it('converts milliseconds in the requested timezone', () => {
    expect(
      timestampToDateTime('1700000000000', 'millis', 'Asia/Shanghai')
    ).toBe(
      moment.tz(1700000000000, 'Asia/Shanghai').format('YYYY-MM-DD HH:mm:ss')
    );
    expect(timestampToDateTime('1700000000000', 'millis', 'UTC')).toBe(
      '2023-11-14 22:13:20'
    );
  });

  it('converts seconds', () => {
    expect(timestampToDateTime('1700000000', 'second', 'UTC')).toBe(
      '2023-11-14 22:13:20'
    );
  });

  it('rejects empty and non-numeric input', () => {
    expect(() => timestampToDateTime('', 'millis', 'UTC')).toThrow(I18nError);
    expect(() => timestampToDateTime('abc', 'millis', 'UTC')).toThrow(
      I18nError
    );
  });

  it('rejects an unknown timezone', () => {
    expect(() => timestampToDateTime('0', 'millis', 'Mars/Olympus')).toThrow(
      I18nError
    );
  });
});

describe('dateTimeToTimestamp', () => {
  it('converts a date string to milliseconds', () => {
    expect(
      dateTimeToTimestamp('2023-11-15 06:13:20', 'millis', 'Asia/Shanghai')
    ).toBe('1700000000000');
  });

  it('converts a date string to seconds', () => {
    expect(
      dateTimeToTimestamp('2023-11-15 06:13:20', 'second', 'Asia/Shanghai')
    ).toBe('1700000000');
  });

  it('rejects an invalid date string', () => {
    expect(() => dateTimeToTimestamp('not a date', 'millis', 'UTC')).toThrow(
      I18nError
    );
  });
});

describe('addLogEntry', () => {
  it('prepends new entries', () => {
    const first = makeEntry({ id: 'a' });
    const second = makeEntry({ id: 'b', input: '1' });

    expect(addLogEntry([first], second).map(entry => entry.id)).toEqual([
      'b',
      'a',
    ]);
  });

  it('replaces an entry with the same parameters instead of duplicating it', () => {
    const first = makeEntry({ id: 'a', output: 'old' });
    const updated = makeEntry({ id: 'b', output: 'new' });

    const result = addLogEntry([first], updated);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 'b', output: 'new' });
  });

  it('caps the log length', () => {
    let entries: TimestampLogEntry[] = [];

    for (let index = 0; index < TIMESTAMP_LOG_LIMIT + 5; index += 1) {
      entries = addLogEntry(
        entries,
        makeEntry({ id: `entry-${index}`, input: String(index) })
      );
    }

    expect(entries).toHaveLength(TIMESTAMP_LOG_LIMIT);
    expect(entries[0].input).toBe(String(TIMESTAMP_LOG_LIMIT + 4));
  });
});

describe('log persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('round-trips entries through localStorage', () => {
    const entries = [makeEntry(), makeEntry({ id: 'entry-2' })];

    saveLogEntries(entries);

    expect(loadLogEntries()).toEqual(entries);
  });

  it('returns an empty list for malformed storage', () => {
    window.localStorage.setItem(TIMESTAMP_LOG_STORAGE_KEY, '{not json');

    expect(loadLogEntries()).toEqual([]);
  });

  it('drops entries with an invalid shape', () => {
    window.localStorage.setItem(
      TIMESTAMP_LOG_STORAGE_KEY,
      JSON.stringify([
        makeEntry(),
        { id: 'bad', kind: 'nope' },
        { ...makeEntry({ id: 'bad-unit' }), unit: 'hours' },
      ])
    );

    expect(loadLogEntries().map(entry => entry.id)).toEqual(['entry-1']);
  });
});

describe('createLogId', () => {
  it('creates unique ids', () => {
    const ids = new Set(Array.from({ length: 50 }, () => createLogId()));

    expect(ids.size).toBe(50);
  });
});

describe('detectTimestampUnit', () => {
  it.each([
    ['1700000000', 'second'],
    ['-1700000000', 'second'],
    ['0', 'second'],
    ['1700000000000', 'millis'],
    ['1700000000000000', 'micros'],
    ['1700000000000000000', 'nanos'],
  ] as const)('detects %s as %s', (input, unit) => {
    expect(detectTimestampUnit(input)).toBe(unit);
  });

  it('returns null for non-numeric input', () => {
    expect(detectTimestampUnit('')).toBeNull();
    expect(detectTimestampUnit('2023-11-15')).toBeNull();
    expect(detectTimestampUnit('12.5')).toBeNull();
  });
});

describe('automatic unit detection', () => {
  it('converts seconds, milliseconds, microseconds and nanoseconds', () => {
    expect(timestampToDateTime('1700000000', 'auto', 'UTC')).toBe(
      '2023-11-14 22:13:20'
    );
    expect(timestampToDateTime('1700000000000', 'auto', 'UTC')).toBe(
      '2023-11-14 22:13:20'
    );
    expect(timestampToDateTime('1700000000000000', 'auto', 'UTC')).toBe(
      '2023-11-14 22:13:20'
    );
    expect(timestampToDateTime('1700000000000000000', 'auto', 'UTC')).toBe(
      '2023-11-14 22:13:20'
    );
  });

  it('supports explicit microsecond and nanosecond units', () => {
    expect(timestampToDateTime('1700000000000000', 'micros', 'UTC')).toBe(
      '2023-11-14 22:13:20'
    );
    expect(timestampToDateTime('1700000000000000000', 'nanos', 'UTC')).toBe(
      '2023-11-14 22:13:20'
    );
  });

  it('rejects auto detection for non-numeric input', () => {
    expect(() => timestampToDateTime('abc', 'auto', 'UTC')).toThrow(I18nError);
  });
});

describe('parseRelativeTime', () => {
  const base = moment.utc('2024-01-01T00:00:00Z');

  it.each([
    ['now', '2024-01-01T00:00:00.000Z'],
    ['现在', '2024-01-01T00:00:00.000Z'],
    ['in 2 hours', '2024-01-01T02:00:00.000Z'],
    ['3 days ago', '2023-12-29T00:00:00.000Z'],
    ['2 hours from now', '2024-01-01T02:00:00.000Z'],
    ['+1d', '2024-01-02T00:00:00.000Z'],
    ['-30m', '2023-12-31T23:30:00.000Z'],
    ['2天前', '2023-12-30T00:00:00.000Z'],
    ['1小时后', '2024-01-01T01:00:00.000Z'],
    ['+2周', '2024-01-15T00:00:00.000Z'],
  ])('parses %s', (input, expected) => {
    expect(parseRelativeTime(input, base)?.toISOString()).toBe(expected);
  });

  it('rejects ambiguous and unrelated text', () => {
    expect(parseRelativeTime('3 days', base)).toBeNull();
    expect(parseRelativeTime('yesterday', base)).toBeNull();
    expect(parseRelativeTime('2023-11-15', base)).toBeNull();
  });
});

describe('absolute date parsing', () => {
  it('parses ISO 8601 with an explicit offset', () => {
    expect(
      dateTimeToTimestamp('2023-11-15T06:13:20Z', 'millis', 'Asia/Shanghai')
    ).toBe(String(Date.UTC(2023, 10, 15, 6, 13, 20)));
    expect(
      dateTimeToTimestamp('2023-11-15T06:13:20+08:00', 'millis', 'UTC')
    ).toBe(String(Date.UTC(2023, 10, 14, 22, 13, 20)));
  });

  it('parses ISO without an offset in the selected timezone', () => {
    expect(
      dateTimeToTimestamp('2023-11-15T06:13:20', 'millis', 'Asia/Shanghai')
    ).toBe('1700000000000');
  });

  it('parses a date-only value as local midnight', () => {
    expect(dateTimeToTimestamp('2023-11-15', 'millis', 'Asia/Shanghai')).toBe(
      String(moment.tz('2023-11-15', 'Asia/Shanghai').valueOf())
    );
  });

  it('parses RFC 2822 dates', () => {
    expect(
      dateTimeToTimestamp('Tue, 14 Nov 2023 22:13:20 GMT', 'second', 'UTC')
    ).toBe('1700000000');
  });

  it('resolves relative input against the provided base time', () => {
    const base = moment.utc('2024-01-01T00:00:00Z');

    expect(dateTimeToTimestamp('in 2 hours', 'millis', 'UTC', base)).toBe(
      String(base.valueOf() + 2 * 60 * 60 * 1000)
    );
  });
});
