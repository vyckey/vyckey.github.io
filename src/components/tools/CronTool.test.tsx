import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import CronTool from './CronTool';

describe('CronTool', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN');
  });

  it('parses the default expression automatically', async () => {
    render(<CronTool />);

    expect((await screen.findAllByText(/每分钟/)).length).toBeGreaterThan(0);
    expect(await screen.findByText('预测未来调度时间')).toBeInTheDocument();
  });

  it('applies a preset and updates the description', async () => {
    const user = userEvent.setup();
    render(<CronTool />);

    await user.click(screen.getByRole('button', { name: '工作日 09:00' }));

    expect(
      (await screen.findAllByText(/每周一至周五 09:00/)).length
    ).toBeGreaterThan(0);
  });

  it('warns when the expression never matches', async () => {
    const user = userEvent.setup();
    render(<CronTool />);

    const input = screen.getByPlaceholderText(
      '例如: 0 9 * * 1 (每周一上午9点)'
    );
    await user.clear(input);
    await user.type(input, '0 0 31 2 *');

    expect(
      await screen.findByText(/未来 5 年内没有匹配的执行时间/)
    ).toBeInTheDocument();
  });
});
