import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import moment from 'moment-timezone';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { TIMESTAMP_LOG_STORAGE_KEY } from '../../utils/timestampLog';
import TimestampPanel from './Timestamp';

const TIMESTAMP = '1700000000000';
const EXPECTED_DATE = moment
  .tz(Number(TIMESTAMP), 'Asia/Shanghai')
  .format('YYYY-MM-DD HH:mm:ss');

function readStoredLog() {
  return JSON.parse(
    window.localStorage.getItem(TIMESTAMP_LOG_STORAGE_KEY) ?? '[]'
  );
}

async function convertDefaultTimestamp() {
  const user = userEvent.setup();
  render(<TimestampPanel />);

  const input = document.querySelector<HTMLInputElement>('#timestamp');
  expect(input).not.toBeNull();

  await user.clear(input as HTMLInputElement);
  await user.type(input as HTMLInputElement, TIMESTAMP);
  await user.click(screen.getAllByRole('button', { name: /转\s*换/ })[0]);

  return user;
}

describe('TimestampPanel conversion log', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('zh-CN');
  });

  it('records every conversion and persists it', async () => {
    await convertDefaultTimestamp();

    expect((await screen.findAllByText(EXPECTED_DATE)).length).toBeGreaterThan(
      0
    );
    expect(screen.getByText('时间戳 → 日期')).toBeInTheDocument();
    expect(screen.getByText(TIMESTAMP)).toBeInTheDocument();

    const stored = readStoredLog();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      kind: 'timestampToDate',
      input: TIMESTAMP,
      unit: 'millis',
      timezone: 'Asia/Shanghai',
      output: EXPECTED_DATE,
    });
  });

  it('edits an entry in place and re-runs the conversion', async () => {
    const user = await convertDefaultTimestamp();

    await user.click(screen.getByRole('button', { name: /编\s*辑/ }));

    const input = screen.getByRole('textbox', { name: '输入' });
    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: /保\s*存/ }));

    expect(
      (await screen.findAllByText('1970-01-01 08:00:00')).length
    ).toBeGreaterThan(0);

    const stored = readStoredLog();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      input: '0',
      output: '1970-01-01 08:00:00',
    });
  });

  it('replays an entry back into the form', async () => {
    const user = await convertDefaultTimestamp();

    const input = document.querySelector<HTMLInputElement>('#timestamp');
    await user.clear(input as HTMLInputElement);
    await user.type(input as HTMLInputElement, '0');

    await user.click(screen.getByRole('button', { name: /重\s*放/ }));

    expect(input).toHaveValue(TIMESTAMP);
    expect((await screen.findAllByText(EXPECTED_DATE)).length).toBeGreaterThan(
      0
    );
  });

  it('clears all entries', async () => {
    const user = await convertDefaultTimestamp();

    await user.click(screen.getByRole('button', { name: /清\s*空/ }));
    const clearButtons = screen.getAllByRole('button', { name: /清\s*空/ });
    await user.click(clearButtons[clearButtons.length - 1]);

    expect(
      await screen.findByText('还没有转换记录，转换一次就会自动记录在这里')
    ).toBeInTheDocument();
    expect(readStoredLog()).toEqual([]);
  });

  it('auto-detects the unit from the digit count', async () => {
    const user = userEvent.setup();
    render(<TimestampPanel />);

    expect(await screen.findByText('自动识别为毫秒(ms)')).toBeInTheDocument();

    await user.click(screen.getAllByRole('combobox')[0]);
    await user.click(await screen.findByRole('option', { name: '自动识别' }));

    const input = document.querySelector<HTMLInputElement>('#timestamp');
    await user.clear(input as HTMLInputElement);
    await user.type(input as HTMLInputElement, TIMESTAMP);
    await user.click(screen.getAllByRole('button', { name: /转\s*换/ })[0]);

    expect(readStoredLog()[0]).toMatchObject({
      input: TIMESTAMP,
      unit: 'millis',
      output: EXPECTED_DATE,
    });
  });

  it('converts relative date input', async () => {
    const user = userEvent.setup();
    render(<TimestampPanel />);

    const input = document.querySelector<HTMLInputElement>('#date');
    await user.clear(input as HTMLInputElement);
    await user.type(input as HTMLInputElement, '3 天前');
    await user.click(screen.getAllByRole('button', { name: /转\s*换/ })[1]);

    const stored = readStoredLog();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      kind: 'dateToTimestamp',
      input: '3 天前',
    });
  });

  it('fills and converts quick times', async () => {
    const user = userEvent.setup();
    render(<TimestampPanel />);

    await user.click(screen.getByRole('button', { name: /现\s*在/ }));

    const stored = readStoredLog();
    expect(stored).toHaveLength(1);
    expect(stored[0].kind).toBe('dateToTimestamp');
    expect(screen.getByDisplayValue(stored[0].input)).toBeInTheDocument();
  });

  it('records the live timestamp', async () => {
    const user = userEvent.setup();
    render(<TimestampPanel />);

    await user.click(screen.getByRole('button', { name: /记录当前时间/ }));

    const stored = readStoredLog();
    expect(stored).toHaveLength(1);
    expect(stored[0].kind).toBe('timestampToDate');
  });
});
