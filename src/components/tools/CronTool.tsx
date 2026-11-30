import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Descriptions,
  Flex,
  Input,
  List,
  Radio,
  Select,
  Space,
  Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import moment from 'moment-timezone';
import { useTranslation } from 'react-i18next';
import CopyButton from '../CopyButton';
import { translateError } from '../../i18n/translateError';
import { CronExpressionParser } from '../../utils/cronParser';
import type { CronParseResult } from '../../utils/cronParser';
import { CronSchedulePredictor } from '../../utils/cronScheduler';

const { Text } = Typography;

type StartMode = 'now' | 'custom';

interface CronPreset {
  label: string;
  expression: string;
}

const COUNT_OPTIONS = [5, 10, 20].map(value => ({
  value,
  label: String(value),
}));

function toPresets(value: unknown): CronPreset[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map(item => {
      const preset = item as Partial<CronPreset>;
      return {
        label: String(preset.label ?? ''),
        expression: String(preset.expression ?? ''),
      };
    })
    .filter(preset => preset.label && preset.expression);
}

function formatRelativeTime(date: Date, language: string): string {
  const diff = date.getTime() - Date.now();
  const absolute = Math.abs(diff);
  const formatter = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });

  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const month = 30 * day;
  const year = 365 * day;

  if (absolute < minute) {
    return formatter.format(Math.round(diff / 1000), 'second');
  }

  if (absolute < hour) {
    return formatter.format(Math.round(diff / minute), 'minute');
  }

  if (absolute < day) {
    return formatter.format(Math.round(diff / hour), 'hour');
  }

  if (absolute < month) {
    return formatter.format(Math.round(diff / day), 'day');
  }

  if (absolute < year) {
    return formatter.format(Math.round(diff / month), 'month');
  }

  return formatter.format(Math.round(diff / year), 'year');
}

const CronTool: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [expression, setExpression] = useState('* * * * *');
  const [parsedResult, setParsedResult] = useState<CronParseResult | null>(
    null
  );
  const [schedules, setSchedules] = useState<Date[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [noMatch, setNoMatch] = useState(false);
  const [timeZone, setTimeZone] = useState('local');
  const [count, setCount] = useState(5);
  const [startMode, setStartMode] = useState<StartMode>('now');
  const [customStart, setCustomStart] = useState<Dayjs>(() => dayjs());

  const localZone = useMemo(() => moment.tz.guess(), []);
  const effectiveZone = timeZone === 'local' ? undefined : timeZone;
  const displayZone = timeZone === 'local' ? localZone : timeZone;

  const timeZoneOptions = useMemo(
    () => [
      { value: 'local', label: t('cron.timezoneLocal', { zone: localZone }) },
      { value: 'UTC', label: 'UTC' },
      ...moment.tz
        .names()
        .filter(zone => zone !== 'UTC')
        .map(zone => ({ value: zone, label: zone })),
    ],
    [localZone, t]
  );

  const presets = useMemo(
    () => toPresets(t('cron.presetList', { returnObjects: true })),
    [t]
  );

  const runParse = useCallback(
    (value: string) => {
      if (!value.trim()) {
        setError(t('cron.required'));
        setParsedResult(null);
        setSchedules([]);
        setNoMatch(false);
        return;
      }

      try {
        const result = CronExpressionParser.parse(value, t);
        const startDate =
          startMode === 'custom' ? customStart.toDate() : new Date();
        const nextSchedules = CronSchedulePredictor.predictNextSchedules(
          value,
          count,
          startDate,
          effectiveZone
        );

        setParsedResult(result);
        setSchedules(nextSchedules);
        setNoMatch(nextSchedules.length === 0);
        setError(null);
      } catch (err) {
        setError(translateError(t, err));
        setParsedResult(null);
        setSchedules([]);
        setNoMatch(false);
      }
    },
    [t, startMode, customStart, count, effectiveZone]
  );

  // Parse while typing; the explicit button below still works immediately.
  useEffect(() => {
    const timer = setTimeout(() => runParse(expression), 250);
    return () => clearTimeout(timer);
  }, [expression, runParse]);

  const formatSchedule = (date: Date) =>
    moment(date).tz(displayZone).format('YYYY-MM-DD HH:mm:ss z');

  const syntaxFields = t('cron.syntax.fields', {
    returnObjects: true,
  }) as unknown as string[];
  const syntaxSpecials = t('cron.syntax.specials', {
    returnObjects: true,
  }) as unknown as string[];
  const syntaxExamples = t('cron.syntax.exampleList', {
    returnObjects: true,
  }) as unknown as string[];

  return (
    <Flex align="start" justify="space-between" gap={16} wrap>
      <Card title={t('cron.title')} style={{ flex: 1, minWidth: 320 }}>
        <Space.Compact style={{ width: '100%' }}>
          <Input
            value={expression}
            placeholder={t('cron.placeholder')}
            onChange={event => setExpression(event.target.value)}
            onPressEnter={() => runParse(expression)}
          />
          <Button type="primary" onClick={() => runParse(expression)}>
            {t('cron.parse')}
          </Button>
        </Space.Compact>

        <div style={{ marginTop: 12 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('cron.presets')}
          </Text>
          <Flex wrap gap={6} style={{ marginTop: 6 }}>
            {presets.map(preset => (
              <Button
                key={preset.expression}
                size="small"
                type={expression === preset.expression ? 'primary' : 'default'}
                onClick={() => {
                  setExpression(preset.expression);
                  runParse(preset.expression);
                }}>
                {preset.label}
              </Button>
            ))}
          </Flex>
        </div>

        <Flex wrap gap={16} align="flex-end" style={{ marginTop: 16 }}>
          <div>
            <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
              {t('cron.timezone')}
            </Text>
            <Select
              value={timeZone}
              showSearch
              optionFilterProp="label"
              options={timeZoneOptions}
              onChange={value => setTimeZone(value)}
              style={{ width: 230 }}
            />
          </div>

          <div>
            <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
              {t('cron.count')}
            </Text>
            <Select
              value={count}
              options={COUNT_OPTIONS}
              onChange={value => setCount(value)}
              style={{ width: 90 }}
            />
          </div>

          <div>
            <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
              {t('cron.start')}
            </Text>
            <Flex gap={8} align="center">
              <Radio.Group
                value={startMode}
                optionType="button"
                options={[
                  { value: 'now', label: t('cron.startNow') },
                  { value: 'custom', label: t('cron.startCustom') },
                ]}
                onChange={event =>
                  setStartMode(event.target.value as StartMode)
                }
              />
              {startMode === 'custom' && (
                <DatePicker
                  showTime
                  allowClear={false}
                  value={customStart}
                  onChange={value => value && setCustomStart(value)}
                />
              )}
            </Flex>
          </div>
        </Flex>

        {error && (
          <Alert
            type="error"
            showIcon
            message={error}
            style={{ marginTop: 16 }}
          />
        )}

        {!error && noMatch && (
          <Alert
            type="warning"
            showIcon
            message={t('cron.noMatch')}
            style={{ marginTop: 16 }}
          />
        )}

        {parsedResult && (
          <Card
            size="small"
            title={t('cron.result')}
            extra={<CopyButton size="small" value={expression} />}
            style={{ marginTop: 16 }}>
            <Descriptions
              size="small"
              column={1}
              items={[
                {
                  key: 'minute',
                  label: t('cron.fields.minute'),
                  children: parsedResult.minute,
                },
                {
                  key: 'hour',
                  label: t('cron.fields.hour'),
                  children: parsedResult.hour,
                },
                {
                  key: 'dayOfMonth',
                  label: t('cron.fields.dayOfMonth'),
                  children: parsedResult.dayOfMonth,
                },
                {
                  key: 'month',
                  label: t('cron.fields.month'),
                  children: parsedResult.month,
                },
                {
                  key: 'dayOfWeek',
                  label: t('cron.fields.dayOfWeek'),
                  children: parsedResult.dayOfWeek,
                },
              ]}
            />
            <Text strong>
              {t('cron.description')}: {parsedResult.description}
            </Text>
          </Card>
        )}

        {schedules.length > 0 && (
          <Card
            size="small"
            title={t('cron.nextRuns')}
            extra={
              <CopyButton
                size="small"
                value={schedules.map(formatSchedule).join('\n')}>
                {t('cron.copyAll')}
              </CopyButton>
            }
            style={{ marginTop: 16 }}>
            <List
              size="small"
              dataSource={schedules}
              renderItem={date => (
                <List.Item>
                  <Flex
                    justify="space-between"
                    align="center"
                    gap={12}
                    style={{ width: '100%' }}>
                    <Text>{formatSchedule(date)}</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {formatRelativeTime(date, i18n.language)}
                    </Text>
                  </Flex>
                </List.Item>
              )}
            />
          </Card>
        )}
      </Card>

      <Card
        title={t('cron.syntax.title')}
        style={{ flex: '0 1 420px', minWidth: 300 }}>
        <div>
          <p>{t('cron.syntax.intro')}</p>
          <ul>
            {syntaxFields.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>{t('cron.syntax.special')}</p>
          <ul>
            {syntaxSpecials.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>{t('cron.syntax.examples')}</p>
          <ul>
            {syntaxExamples.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </Card>
    </Flex>
  );
};

export default CronTool;
