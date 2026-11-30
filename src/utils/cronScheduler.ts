import moment from 'moment-timezone';
import { CronExpressionParser } from './cronParser';
import type { CronFields } from './cronParser';

/** How far ahead to look for a matching run when the expression is sparse. */
const HORIZON_YEARS = 5;

function expandField(expression: string, min: number, max: number): number[] {
  if (expression === '*') {
    return Array.from({ length: max - min + 1 }, (_, index) => min + index);
  }

  const values = new Set<number>();

  for (const part of expression.split(',')) {
    const [rangeText, stepText] = part.split('/');
    const step = stepText ? parseInt(stepText, 10) : 1;

    let start = min;
    let end = max;

    if (rangeText !== '*') {
      if (rangeText.includes('-')) {
        const [rangeStart, rangeEnd] = rangeText.split('-').map(Number);
        start = rangeStart;
        end = rangeEnd;
      } else {
        start = parseInt(rangeText, 10);
        // `5/10` means "start at 5, then every 10 up to the field maximum".
        end = stepText ? max : start;
      }
    }

    for (let value = start; value <= end; value += step) {
      if (value >= min && value <= max) {
        values.add(value);
      }
    }
  }

  return [...values].sort((a, b) => a - b);
}

function expandDayOfWeek(expression: string): number[] {
  // Both 0 and 7 mean Sunday; normalize 7 to 0.
  const values = expandField(expression, 0, 7).map(value =>
    value === 7 ? 0 : value
  );

  return [...new Set(values)].sort((a, b) => a - b);
}

export class CronSchedulePredictor {
  /**
   * Forecast the next N schedule times based on a cron expression.
   *
   * Times are aligned to the start of a minute and evaluated in `timeZone`
   * (an IANA zone such as `Asia/Shanghai`). When omitted, the browser's local
   * timezone is used.
   */
  static predictNextSchedules(
    expression: string,
    count: number = 5,
    startDate: Date = new Date(),
    timeZone?: string
  ): Date[] {
    if (count <= 0) {
      return [];
    }

    let fields: CronFields;
    try {
      fields = CronExpressionParser.parseFields(expression);
    } catch (error) {
      console.error('Error predicting schedules:', error);
      return [];
    }

    const zone = timeZone ?? moment.tz.guess();
    const start = moment(startDate.getTime()).tz(zone);
    const startDay = start.clone().startOf('day');
    const end = start.clone().add(HORIZON_YEARS, 'years');

    const minutes = expandField(fields.minute, 0, 59);
    const hours = expandField(fields.hour, 0, 23);
    const months = expandField(fields.month, 1, 12);
    const daysOfMonth = expandField(fields.dayOfMonth, 1, 31);
    const daysOfWeek = expandDayOfWeek(fields.dayOfWeek);

    const schedules: Date[] = [];
    const maxDays = 366 * HORIZON_YEARS + 1;

    for (let offset = 0; offset <= maxDays; offset += 1) {
      if (schedules.length >= count) {
        break;
      }

      const day = startDay.clone().add(offset, 'days');

      if (!months.includes(day.month() + 1)) {
        continue;
      }

      const dayOfMonthMatches = daysOfMonth.includes(day.date());
      const dayOfWeekMatches = daysOfWeek.includes(day.day());

      // Standard cron uses OR when both day-of-month and day-of-week are
      // restricted; a wildcard in either field falls back to AND.
      const dayMatches =
        fields.dayOfMonth !== '*' && fields.dayOfWeek !== '*'
          ? dayOfMonthMatches || dayOfWeekMatches
          : dayOfMonthMatches && dayOfWeekMatches;

      if (!dayMatches) {
        continue;
      }

      for (const hour of hours) {
        for (const minute of minutes) {
          const candidate = day
            .clone()
            .hour(hour)
            .minute(minute)
            .second(0)
            .millisecond(0);

          // Skip times that do not exist because of a DST transition.
          if (candidate.hour() !== hour || candidate.minute() !== minute) {
            continue;
          }

          if (candidate.valueOf() <= start.valueOf()) {
            continue;
          }

          if (candidate.valueOf() > end.valueOf()) {
            return schedules;
          }

          schedules.push(candidate.toDate());

          if (schedules.length >= count) {
            return schedules;
          }
        }
      }
    }

    return schedules;
  }
}
