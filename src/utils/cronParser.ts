import type { TFunction } from 'i18next';
import { I18nError } from './errors';

export interface CronFields {
  minute: string;
  hour: string;
  dayOfMonth: string;
  month: string;
  dayOfWeek: string;
}

export interface CronParseResult extends CronFields {
  description: string;
}

type CronFieldKey = keyof CronFields;

const FIELD_LIMITS: Record<
  CronFieldKey,
  { min: number; max: number; labelKey: string }
> = {
  minute: { min: 0, max: 59, labelKey: 'cron.fields.minute' },
  hour: { min: 0, max: 23, labelKey: 'cron.fields.hour' },
  dayOfMonth: { min: 1, max: 31, labelKey: 'cron.fields.dayOfMonth' },
  month: { min: 1, max: 12, labelKey: 'cron.fields.month' },
  dayOfWeek: { min: 0, max: 7, labelKey: 'cron.fields.dayOfWeek' },
};

interface TimeDescription {
  text: string;
  /** Interval-style descriptions such as "every 5 minutes". */
  interval: boolean;
}

export class CronExpressionParser {
  /**
   * Parse and validate a standard 5-field cron expression.
   *
   * Supported tokens per field: `*`, single numbers, lists (`1,3,5`),
   * ranges (`1-5`) and steps (`0/5`, `1-10/2`, `5/10`).
   */
  static parse(expression: string, t: TFunction): CronParseResult {
    const fields = this.parseFields(expression, t);
    return {
      ...fields,
      description: this.describeCron(fields, t),
    };
  }

  static parseFields(expression: string, t?: TFunction): CronFields {
    const parts = expression.trim().split(/\s+/);

    if (parts.length !== 5) {
      throw new I18nError('cron.errors.fieldCount');
    }

    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;

    this.assertField(minute, 'minute', t);
    this.assertField(hour, 'hour', t);
    this.assertField(dayOfMonth, 'dayOfMonth', t);
    this.assertField(month, 'month', t);
    this.assertField(dayOfWeek, 'dayOfWeek', t);

    return { minute, hour, dayOfMonth, month, dayOfWeek };
  }

  private static translate(t: TFunction, key: string): string {
    return (t as unknown as (key: string) => string)(key);
  }

  private static assertField(
    field: string,
    fieldKey: CronFieldKey,
    t?: TFunction
  ): void {
    const { min, max, labelKey } = FIELD_LIMITS[fieldKey];
    // Callers that only need the parsed fields (e.g. the scheduler) can omit
    // `t`; the raw key is then stored instead of a localized label.
    const label = t ? this.translate(t, labelKey) : labelKey;

    if (!field) {
      throw new I18nError('cron.errors.fieldEmpty', { label });
    }

    for (const part of field.split(',')) {
      if (!part) {
        throw new I18nError('cron.errors.listItemEmpty', { label });
      }

      const segments = part.split('/');
      if (segments.length > 2) {
        throw new I18nError('cron.errors.format', { label, part });
      }

      const [range, stepText] = segments;
      if (!range) {
        throw new I18nError('cron.errors.format', { label, part });
      }

      if (stepText !== undefined) {
        const step = Number(stepText);
        if (!Number.isInteger(step) || step <= 0) {
          throw new I18nError('cron.errors.step', { label, part });
        }
      }

      if (range === '*') {
        continue;
      }

      if (range === '?') {
        throw new I18nError('cron.errors.question', { label });
      }

      if (range.includes('-')) {
        const rangeParts = range.split('-');
        if (rangeParts.length !== 2 || !rangeParts[0] || !rangeParts[1]) {
          throw new I18nError('cron.errors.rangeFormat', { label, part });
        }

        const start = Number(rangeParts[0]);
        const end = Number(rangeParts[1]);

        this.assertNumber(start, min, max, label);
        this.assertNumber(end, min, max, label);

        if (start > end) {
          throw new I18nError('cron.errors.rangeOrder', { label, part });
        }
      } else {
        this.assertNumber(Number(range), min, max, label);
      }
    }
  }

  private static assertNumber(
    value: number,
    min: number,
    max: number,
    label: string
  ): void {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new I18nError('cron.errors.valueRange', {
        label,
        min,
        max,
        value,
      });
    }
  }

  private static describeCron(fields: CronFields, t: TFunction): string {
    const { minute, hour, dayOfMonth, month, dayOfWeek } = fields;
    const time = this.describeTime(minute, hour, t);
    const day = this.describeDay(dayOfMonth, dayOfWeek, t);
    const monthText = this.describeMonth(month, t);
    const unrestricted =
      dayOfMonth === '*' && dayOfWeek === '*' && month === '*';

    if (time.interval && unrestricted) {
      return time.text;
    }

    return t(
      time.interval
        ? 'cron.describe.intervalTemplate'
        : 'cron.describe.template',
      { day, month: monthText, time: time.text }
    );
  }

  private static describeTime(
    minute: string,
    hour: string,
    t: TFunction
  ): TimeDescription {
    if (minute === '*' && hour === '*') {
      return { text: t('cron.describe.everyMinute'), interval: true };
    }

    if (minute === '0' && hour === '*') {
      return { text: t('cron.describe.everyHour'), interval: true };
    }

    if (this.isStep(minute) && hour === '*') {
      return {
        text: t('cron.describe.everyNMinutes', { count: minute.split('/')[1] }),
        interval: true,
      };
    }

    if (this.isSingle(minute) && hour === '*') {
      return {
        text: t('cron.describe.everyHourAtMinute', { minute }),
        interval: true,
      };
    }

    if (minute === '*' && this.isStep(hour)) {
      return {
        text: t('cron.describe.everyMinuteInNHours', {
          count: hour.split('/')[1],
        }),
        interval: true,
      };
    }

    if (minute === '*' && this.isSingle(hour)) {
      return {
        text: t('cron.describe.everyMinuteInHour', { hour }),
        interval: true,
      };
    }

    if (this.isSingle(minute) && this.isStep(hour)) {
      return {
        text: t('cron.describe.everyNHoursAtMinute', {
          count: hour.split('/')[1],
          minute,
        }),
        interval: true,
      };
    }

    if (this.isStep(minute) && this.isSingle(hour)) {
      return {
        text: t('cron.describe.everyNMinutesInHour', {
          count: minute.split('/')[1],
          hour,
        }),
        interval: true,
      };
    }

    if (this.isStep(minute) && this.isListOrRange(hour)) {
      return {
        text: t('cron.describe.everyNMinutesInHours', {
          count: minute.split('/')[1],
          hours: this.formatNumberList(hour, t),
        }),
        interval: true,
      };
    }

    if (this.isSingle(minute) && this.isSingle(hour)) {
      return {
        text: `${this.pad(hour)}:${this.pad(minute)}`,
        interval: false,
      };
    }

    if (minute === '0' && this.isListOrRange(hour)) {
      return {
        text: t('cron.describe.atHours', {
          hours: this.formatNumberList(hour, t),
        }),
        interval: false,
      };
    }

    if (this.isListOrRange(minute) && this.isListOrRange(hour)) {
      return {
        text: t('cron.describe.atHoursMinute', {
          hours: this.formatNumberList(hour, t),
          minute: this.formatNumberList(minute, t),
        }),
        interval: false,
      };
    }

    if (this.isSingle(minute) && this.isListOrRange(hour)) {
      return {
        text: t('cron.describe.atHoursMinute', {
          hours: this.formatNumberList(hour, t),
          minute,
        }),
        interval: false,
      };
    }

    if (this.isListOrRange(minute) && this.isSingle(hour)) {
      return {
        text: t('cron.describe.atHoursMinute', {
          hours: hour,
          minute: this.formatNumberList(minute, t),
        }),
        interval: false,
      };
    }

    if (minute === '*' && this.isListOrRange(hour)) {
      return {
        text: t('cron.describe.everyMinuteInHours', {
          hours: this.formatNumberList(hour, t),
        }),
        interval: true,
      };
    }

    return {
      text: t('cron.describe.timeFields', { minute, hour }),
      interval: false,
    };
  }

  private static describeDay(
    dayOfMonth: string,
    dayOfWeek: string,
    t: TFunction
  ): string {
    if (dayOfMonth === '*' && dayOfWeek === '*') {
      return t('cron.describe.everyDay');
    }

    if (dayOfWeek === '*') {
      return this.describeDayOfMonth(dayOfMonth, t);
    }

    if (dayOfMonth === '*') {
      return this.describeWeekday(dayOfWeek, t);
    }

    return t('cron.describe.andWeekday', {
      days: this.describeDayOfMonth(dayOfMonth, t),
      weekday: this.describeWeekday(dayOfWeek, t),
    });
  }

  private static describeDayOfMonth(expression: string, t: TFunction): string {
    const stepRange = /^(\d+)-(\d+)\/(\d+)$/.exec(expression);
    if (stepRange) {
      return t('cron.describe.dayOfMonthStepRange', {
        start: stepRange[1],
        end: stepRange[2],
        step: stepRange[3],
      });
    }

    const stepFrom = /^(\d+)\/(\d+)$/.exec(expression);
    if (stepFrom) {
      return t('cron.describe.dayOfMonthStepFrom', {
        start: stepFrom[1],
        step: stepFrom[2],
      });
    }

    if (this.isStep(expression)) {
      return t('cron.describe.dayOfMonthStepFrom', {
        start: '1',
        step: expression.split('/')[1],
      });
    }

    const range = /^(\d+)-(\d+)$/.exec(expression);
    if (range) {
      return t('cron.describe.dayOfMonthRange', {
        start: range[1],
        end: range[2],
      });
    }

    return t('cron.describe.dayOfMonth', {
      days: this.formatNumberList(expression, t),
    });
  }

  private static describeWeekday(expression: string, t: TFunction): string {
    if (this.isSingle(expression)) {
      return t('cron.describe.weekdayName', {
        name: this.weekdayShort(expression, t),
      });
    }

    const range = /^(\d+)-(\d+)$/.exec(expression);
    if (range) {
      return t('cron.describe.weekdayRange', {
        start: this.weekdayShort(range[1], t),
        end: this.weekdayShort(range[2], t),
      });
    }

    const weekdays = this.expandWeekdays(expression);
    if (weekdays.length === 7) {
      return t('cron.describe.everyDay');
    }

    const names = weekdays.map(value => this.weekdayShort(String(value), t));

    return t('cron.describe.weekdayList', {
      days: names.join(this.translate(t, 'cron.describe.listSeparator')),
    });
  }

  /** Expand a weekday field into unique 0-6 values (7 is folded into 0). */
  private static expandWeekdays(expression: string): number[] {
    const values = new Set<number>();

    for (const part of expression.split(',')) {
      const [rangeText, stepText] = part.split('/');
      const step = stepText ? parseInt(stepText, 10) : 1;

      let start = 0;
      let end = 7;

      if (rangeText !== '*') {
        if (rangeText.includes('-')) {
          const [rangeStart, rangeEnd] = rangeText.split('-').map(Number);
          start = rangeStart;
          end = rangeEnd;
        } else {
          start = parseInt(rangeText, 10);
          end = stepText ? 7 : start;
        }
      }

      for (let value = start; value <= end; value += step) {
        values.add(value === 7 ? 0 : value);
      }
    }

    return [...values].sort((a, b) => a - b);
  }

  private static describeMonth(expression: string, t: TFunction): string {
    if (expression === '*') {
      return '';
    }

    if (this.isStep(expression)) {
      return t('cron.describe.monthEveryN', {
        count: expression.split('/')[1],
      });
    }

    const range = /^(\d+)-(\d+)$/.exec(expression);
    if (range) {
      return t('cron.describe.monthRange', {
        start: range[1],
        end: range[2],
      });
    }

    return t('cron.describe.month', {
      months: this.formatNumberList(expression, t),
    });
  }

  private static formatNumberList(expression: string, t: TFunction): string {
    const separator = this.translate(t, 'cron.describe.listSeparator');

    return expression
      .split(',')
      .map(part => {
        const range = /^(\d+)-(\d+)$/.exec(part);
        if (range) {
          return t('cron.describe.numberRange', {
            start: range[1],
            end: range[2],
          });
        }

        return part;
      })
      .join(separator);
  }

  private static weekdayShort(value: string, t: TFunction): string {
    const dayNames = t('cron.weekdays', {
      returnObjects: true,
    }) as unknown as string[];

    return dayNames[parseInt(value, 10)] ?? value;
  }

  private static isSingle(expression: string): boolean {
    return /^\d+$/.test(expression);
  }

  private static isStep(expression: string): boolean {
    return /^\*\/\d+$/.test(expression);
  }

  private static isListOrRange(expression: string): boolean {
    return /^\d+([-,]\d+)*$/.test(expression);
  }

  private static pad(value: string): string {
    return value.padStart(2, '0');
  }
}
