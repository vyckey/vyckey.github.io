import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  message,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import moment from 'moment-timezone';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  HistoryOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { translateError } from '../../i18n/translateError';
import { copyText } from '../../utils/clipboard';
import {
  addLogEntry,
  createLogId,
  DATE_TIME_FORMAT,
  detectTimestampUnit,
  loadLogEntries,
  resolveTimestampUnit,
  runConversion,
  saveLogEntries,
} from '../../utils/timestampLog';
import type {
  TimestampConversion,
  TimestampConversionKind,
  TimestampConversionRequest,
  TimestampLogEntry,
  TimestampOutputUnit,
  TimestampUnit,
  TimestampUnitChoice,
} from '../../utils/timestampLog';
import CopyButton from '../CopyButton';

const DEFAULT_TIMEZONE = 'Asia/Shanghai';

const UNIT_LABEL_KEYS = {
  second: 'timestamp.units.seconds',
  millis: 'timestamp.units.millis',
  micros: 'timestamp.units.micros',
  nanos: 'timestamp.units.nanos',
} as const;

interface TimestampProps {
  /** Record the live timestamp into the conversion log. */
  onRecord?: (timestamp: string, unit: TimestampOutputUnit) => void;
}

const Timestamp: React.FC<TimestampProps> = ({ onRecord }) => {
  const { t } = useTranslation();
  const [nowTime, setNowTime] = useState(moment());
  const [isRunning, setIsRunning] = useState(true);
  const [isSeconds, setIsSeconds] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isRunning) {
      const timer = setInterval(() => {
        setNowTime(moment());
      }, 1000);
      timerRef.current = timer;
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isRunning]);

  const displayTimestamp = isSeconds
    ? Math.floor(nowTime.valueOf() / 1000)
    : nowTime.valueOf();

  async function copyTimestamp() {
    try {
      await copyText(String(displayTimestamp));
      message.success(t('common.copySuccess'));
    } catch (err) {
      console.error('copy timestamp fail', err);
      message.error(t('common.copyFailed'));
    }
  }

  const unit = isSeconds
    ? t('timestamp.unitSecond')
    : t('timestamp.unitMillisecond');

  return (
    <Card
      title={t('timestamp.currentTitle')}
      variant="borderless"
      style={{ textAlign: 'center' }}>
      <Button
        color="default"
        variant="link"
        style={{ fontSize: 38 }}
        onClick={copyTimestamp}>
        {displayTimestamp}
      </Button>
      {unit}
      <p style={{ fontSize: 20 }}>{nowTime.format('YYYY-MM-DD HH:mm:ss')}</p>
      <Space wrap>
        <Button onClick={() => setIsSeconds(!isSeconds)}>
          {t('timestamp.switchTo', {
            unit: isSeconds
              ? t('timestamp.unitMillisecond')
              : t('timestamp.unitSecond'),
          })}
        </Button>
        <Button
          variant="solid"
          style={{
            backgroundColor: isRunning ? 'red' : 'green',
            color: '#fff',
          }}
          onClick={() => setIsRunning(!isRunning)}>
          {isRunning ? t('common.pause') : t('common.start')}
        </Button>
        <Button
          icon={<HistoryOutlined />}
          onClick={() =>
            onRecord?.(
              String(displayTimestamp),
              isSeconds ? 'second' : 'millis'
            )
          }>
          {t('timestamp.recordNow')}
        </Button>
      </Space>
    </Card>
  );
};

interface TimeConvertFormData {
  timestamp: number;
  type: TimestampUnitChoice;
  timezone: string;
}

interface DateConvertFormData {
  date: string;
  type: TimestampOutputUnit;
  timezone: string;
}

interface QuickAction {
  key: string;
  label: string;
  startOfDay?: boolean;
  amount?: number;
  unit?: moment.unitOfTime.DurationConstructor;
}

const TimestampPanel: React.FC = () => {
  const { t } = useTranslation();
  const [timestampForm] = Form.useForm<TimeConvertFormData>();
  const [dateForm] = Form.useForm<DateConvertFormData>();
  const [dateValue, setDateValue] = useState('');
  const [timeValue, setTimeValue] = useState<number | null>(null);
  const [log, setLog] = useState<TimestampLogEntry[]>(loadLogEntries);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TimestampConversion | null>(null);

  useEffect(() => {
    saveLogEntries(log);
  }, [log]);

  const allUnitOptions = useMemo<{ value: TimestampUnit; label: string }[]>(
    () => [
      { value: 'second', label: t('timestamp.units.seconds') },
      { value: 'millis', label: t('timestamp.units.millis') },
      { value: 'micros', label: t('timestamp.units.micros') },
      { value: 'nanos', label: t('timestamp.units.nanos') },
    ],
    [t]
  );

  const dateUnitOptions = useMemo(
    () =>
      allUnitOptions.filter(
        option => option.value === 'second' || option.value === 'millis'
      ),
    [allUnitOptions]
  );

  const timestampUnitOptions = useMemo<
    { value: TimestampUnitChoice; label: string }[]
  >(
    () => [
      { value: 'auto', label: t('timestamp.units.auto') },
      ...allUnitOptions,
    ],
    [allUnitOptions, t]
  );

  const quickActions = useMemo<QuickAction[]>(
    () => [
      { key: 'now', label: t('timestamp.quick.now') },
      { key: 'today', label: t('timestamp.quick.today'), startOfDay: true },
      {
        key: 'hourAgo',
        label: t('timestamp.quick.hourAgo'),
        amount: -1,
        unit: 'hours',
      },
      {
        key: 'hourLater',
        label: t('timestamp.quick.hourLater'),
        amount: 1,
        unit: 'hours',
      },
      {
        key: 'dayAgo',
        label: t('timestamp.quick.dayAgo'),
        amount: -1,
        unit: 'days',
      },
      {
        key: 'dayLater',
        label: t('timestamp.quick.dayLater'),
        amount: 1,
        unit: 'days',
      },
      {
        key: 'weekAgo',
        label: t('timestamp.quick.weekAgo'),
        amount: -1,
        unit: 'weeks',
      },
      {
        key: 'weekLater',
        label: t('timestamp.quick.weekLater'),
        amount: 1,
        unit: 'weeks',
      },
    ],
    [t]
  );

  const timezoneOptions = useMemo(
    () =>
      moment.tz.names().map(name => ({
        label: name,
        value: name,
      })),
    []
  );

  const unitLabel = (unit: TimestampUnit) => t(UNIT_LABEL_KEYS[unit]);

  function applyOutput(kind: TimestampConversionKind, output: string) {
    if (kind === 'timestampToDate') {
      setDateValue(output);
    } else {
      setTimeValue(output ? Number(output) : null);
    }
  }

  function syncForm(entry: TimestampConversion) {
    if (entry.kind === 'timestampToDate') {
      timestampForm.setFieldsValue({
        timestamp: Number(entry.input),
        type: entry.unit,
        timezone: entry.timezone,
      });
    } else {
      dateForm.setFieldsValue({
        date: entry.input,
        type: entry.unit === 'second' ? 'second' : 'millis',
        timezone: entry.timezone,
      });
    }
  }

  function convert(
    kind: TimestampConversionKind,
    values: TimeConvertFormData | DateConvertFormData
  ): boolean {
    const raw = 'timestamp' in values ? values.timestamp : values.date;
    const input = raw === null || raw === undefined ? '' : String(raw).trim();
    const request: TimestampConversionRequest = {
      kind,
      input,
      unit: values.type,
      timezone: values.timezone,
    };

    try {
      const output = runConversion(request);
      const resolvedUnit: TimestampUnit =
        kind === 'timestampToDate'
          ? resolveTimestampUnit(input, values.type as TimestampUnitChoice)
          : values.type === 'second'
            ? 'second'
            : 'millis';

      applyOutput(kind, output);
      setLog(entries =>
        addLogEntry(entries, {
          ...request,
          unit: resolvedUnit,
          id: createLogId(),
          output,
          createdAt: Date.now(),
        })
      );
      return true;
    } catch (err) {
      applyOutput(kind, '');
      message.error(translateError(t, err));
      return false;
    }
  }

  function recordCurrent(timestamp: string, unit: TimestampOutputUnit) {
    const timezone =
      (timestampForm.getFieldValue('timezone') as string) || DEFAULT_TIMEZONE;

    timestampForm.setFieldsValue({
      timestamp: Number(timestamp),
      type: unit,
      timezone,
    });
    if (
      convert('timestampToDate', {
        timestamp: Number(timestamp),
        type: unit,
        timezone,
      })
    ) {
      message.success(t('timestamp.recorded'));
    }
  }

  function applyQuickAction(action: QuickAction) {
    const timezone =
      (dateForm.getFieldValue('timezone') as string) || DEFAULT_TIMEZONE;
    const unit =
      (dateForm.getFieldValue('type') as TimestampOutputUnit) || 'millis';

    let target = moment.tz(timezone);

    if (action.startOfDay) {
      target = target.startOf('day');
    }
    if (action.amount !== undefined && action.unit) {
      target = target.add(action.amount, action.unit);
    }

    const date = target.format(DATE_TIME_FORMAT);
    dateForm.setFieldsValue({ date });
    convert('dateToTimestamp', { date, type: unit, timezone });
  }

  function startEdit(entry: TimestampLogEntry) {
    setEditingId(entry.id);
    setDraft({
      kind: entry.kind,
      input: entry.input,
      unit: entry.unit,
      timezone: entry.timezone,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
  }

  function saveEdit(entry: TimestampLogEntry) {
    if (!draft) {
      return;
    }

    try {
      const output = runConversion(draft);
      setLog(entries =>
        entries.map(item =>
          item.id === entry.id ? { ...item, ...draft, output } : item
        )
      );
      applyOutput(draft.kind, output);
      message.success(t('timestamp.log.updateSuccess'));
      cancelEdit();
    } catch (err) {
      message.error(translateError(t, err));
    }
  }

  function replay(entry: TimestampLogEntry) {
    try {
      const output = runConversion(entry);
      applyOutput(entry.kind, output);
      syncForm(entry);
      setLog(entries =>
        addLogEntry(entries, {
          ...entry,
          output,
          createdAt: Date.now(),
        })
      );
      message.success(t('timestamp.log.replaySuccess'));
    } catch (err) {
      message.error(translateError(t, err));
    }
  }

  function removeEntry(id: string) {
    setLog(entries => entries.filter(entry => entry.id !== id));
    if (editingId === id) {
      cancelEdit();
    }
    message.success(t('timestamp.log.deleted'));
  }

  function clearLog() {
    setLog([]);
    cancelEdit();
    message.success(t('timestamp.log.cleared'));
  }

  const isEditing = (entry: TimestampLogEntry) =>
    entry.id === editingId && draft !== null;

  const columns: ColumnsType<TimestampLogEntry> = [
    {
      title: t('timestamp.log.conversionType'),
      dataIndex: 'kind',
      width: 130,
      render: (kind: TimestampConversionKind) => (
        <Tag color={kind === 'timestampToDate' ? 'blue' : 'green'}>
          {t(`timestamp.log.type.${kind}`)}
        </Tag>
      ),
    },
    {
      title: t('timestamp.log.input'),
      dataIndex: 'input',
      width: 180,
      render: (value: string, entry) =>
        entry.id === editingId && draft ? (
          <Input
            size="small"
            aria-label={t('timestamp.log.input')}
            value={draft.input}
            onChange={event =>
              setDraft({ ...draft, input: event.target.value })
            }
          />
        ) : (
          <Typography.Text code>{value}</Typography.Text>
        ),
    },
    {
      title: t('timestamp.log.unit'),
      dataIndex: 'unit',
      width: 110,
      render: (value: TimestampUnit, entry) =>
        entry.id === editingId && draft ? (
          <Select
            size="small"
            value={draft.unit}
            options={
              entry.kind === 'timestampToDate'
                ? allUnitOptions
                : dateUnitOptions
            }
            onChange={unit => setDraft({ ...draft, unit })}
            style={{ width: 104 }}
          />
        ) : (
          unitLabel(value)
        ),
    },
    {
      title: t('timestamp.log.timezone'),
      dataIndex: 'timezone',
      width: 170,
      render: (value: string, entry) =>
        entry.id === editingId && draft ? (
          <Select
            size="small"
            showSearch
            value={draft.timezone}
            options={timezoneOptions}
            onChange={timezone => setDraft({ ...draft, timezone })}
            style={{ width: 156 }}
          />
        ) : (
          value
        ),
    },
    {
      title: t('timestamp.log.output'),
      dataIndex: 'output',
      width: 210,
      render: (value: string) => (
        <Space size={2}>
          <Typography.Text code style={{ wordBreak: 'break-all' }}>
            {value}
          </Typography.Text>
          <CopyButton value={value} size="small" />
        </Space>
      ),
    },
    {
      title: t('timestamp.log.createdAt'),
      dataIndex: 'createdAt',
      width: 170,
      render: (value: number) => moment(value).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: t('timestamp.log.actions'),
      key: 'actions',
      width: 180,
      render: (_, entry) => (
        <Space size={2}>
          {isEditing(entry) ? (
            <>
              <Tooltip title={t('timestamp.log.save')}>
                <Button
                  size="small"
                  type="primary"
                  aria-label={t('timestamp.log.save')}
                  icon={<CheckOutlined />}
                  onClick={() => saveEdit(entry)}
                />
              </Tooltip>
              <Tooltip title={t('timestamp.log.cancel')}>
                <Button
                  size="small"
                  aria-label={t('timestamp.log.cancel')}
                  icon={<CloseOutlined />}
                  onClick={cancelEdit}
                />
              </Tooltip>
            </>
          ) : (
            <>
              <Tooltip title={t('timestamp.log.replay')}>
                <Button
                  size="small"
                  aria-label={t('timestamp.log.replay')}
                  icon={<ReloadOutlined />}
                  onClick={() => replay(entry)}
                />
              </Tooltip>
              <Tooltip title={t('timestamp.log.edit')}>
                <Button
                  size="small"
                  aria-label={t('timestamp.log.edit')}
                  icon={<EditOutlined />}
                  onClick={() => startEdit(entry)}
                />
              </Tooltip>
              <Popconfirm
                title={t('timestamp.log.deleteConfirm')}
                okText={t('timestamp.log.delete')}
                cancelText={t('timestamp.log.cancel')}
                onConfirm={() => removeEntry(entry.id)}>
                <Button
                  size="small"
                  danger
                  aria-label={t('timestamp.log.delete')}
                  icon={<DeleteOutlined />}
                />
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Timestamp onRecord={recordCurrent} />
      <Card>
        <h3>
          <ClockCircleOutlined /> {t('timestamp.timestampToDate')}
        </h3>
        <Form<TimeConvertFormData>
          form={timestampForm}
          layout="inline"
          initialValues={{
            timestamp: moment.tz(DEFAULT_TIMEZONE).valueOf(),
            type: 'auto',
            timezone: DEFAULT_TIMEZONE,
          }}
          onFinish={values => convert('timestampToDate', values)}>
          <Form.Item
            name="timestamp"
            rules={[
              {
                required: true,
                message: t('timestamp.timestampRequired'),
              },
            ]}>
            <InputNumber style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="type" required={true}>
            <Select options={timestampUnitOptions} />
          </Form.Item>
          <Form.Item name="timezone" required={true}>
            <Select showSearch options={timezoneOptions} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">
              {t('timestamp.convert')}
            </Button>
          </Form.Item>
          <Form.Item>
            <Input
              value={dateValue}
              readOnly
              addonAfter={<CopyButton value={dateValue} size="small" />}
            />
          </Form.Item>
          <Form.Item noStyle shouldUpdate>
            {() => {
              if (timestampForm.getFieldValue('type') !== 'auto') {
                return null;
              }

              const value = timestampForm.getFieldValue('timestamp');
              const detected =
                value === undefined || value === null
                  ? null
                  : detectTimestampUnit(String(value));

              return (
                <div style={{ width: '100%', marginTop: 0, marginBottom: 8 }}>
                  <Typography.Text type={detected ? 'secondary' : 'danger'}>
                    {detected
                      ? t('timestamp.autoDetected', {
                          unit: unitLabel(detected),
                        })
                      : t('timestamp.autoUnknown')}
                  </Typography.Text>
                </div>
              );
            }}
          </Form.Item>
        </Form>

        <h3>
          <CalendarOutlined /> {t('timestamp.dateToTimestamp')}
        </h3>
        <Form<DateConvertFormData>
          form={dateForm}
          layout="inline"
          initialValues={{
            date: moment.tz(DEFAULT_TIMEZONE).format(DATE_TIME_FORMAT),
            type: 'millis',
            timezone: DEFAULT_TIMEZONE,
          }}
          onFinish={values => convert('dateToTimestamp', values)}>
          <Form.Item
            name="date"
            rules={[
              {
                required: true,
                message: t('timestamp.dateRequired'),
              },
            ]}>
            <Input style={{ width: 200 }} placeholder="YYYY-MM-DD HH:mm:ss" />
          </Form.Item>
          <Form.Item name="type" required={true}>
            <Select options={dateUnitOptions} />
          </Form.Item>
          <Form.Item name="timezone" required={true}>
            <Select showSearch options={timezoneOptions} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">
              {t('timestamp.convert')}
            </Button>
          </Form.Item>
          <Form.Item>
            <InputNumber
              value={timeValue}
              style={{ width: 180 }}
              readOnly
              addonAfter={
                <CopyButton
                  value={timeValue === null ? '' : String(timeValue)}
                  size="small"
                />
              }
            />
          </Form.Item>
        </Form>

        <div style={{ marginTop: 12 }}>
          <Space size={4} wrap>
            <Typography.Text type="secondary">
              {t('timestamp.quick.label')}
            </Typography.Text>
            {quickActions.map(action => (
              <Button
                key={action.key}
                size="small"
                onClick={() => applyQuickAction(action)}>
                {action.label}
              </Button>
            ))}
          </Space>
        </div>
        <Typography.Text
          type="secondary"
          style={{ display: 'block', fontSize: 12, marginTop: 8 }}>
          {t('timestamp.dateInputHint')}
        </Typography.Text>
      </Card>

      <Card
        title={
          <Space>
            <HistoryOutlined />
            {t('timestamp.log.title')}
            <Tag>{log.length}</Tag>
          </Space>
        }
        extra={
          <Popconfirm
            title={t('timestamp.log.clearConfirm')}
            okText={t('common.clear')}
            cancelText={t('timestamp.log.cancel')}
            onConfirm={clearLog}
            disabled={log.length === 0}>
            <Button danger disabled={log.length === 0}>
              {t('common.clear')}
            </Button>
          </Popconfirm>
        }>
        <Table<TimestampLogEntry>
          rowKey="id"
          size="small"
          columns={columns}
          dataSource={log}
          pagination={log.length > 10 ? { pageSize: 10 } : false}
          scroll={{ x: 1180 }}
          locale={{ emptyText: t('timestamp.log.empty') }}
        />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {t('timestamp.log.persistHint')}
        </Typography.Text>
      </Card>
    </Space>
  );
};

export default TimestampPanel;
