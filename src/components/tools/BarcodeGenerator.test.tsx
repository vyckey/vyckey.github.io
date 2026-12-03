import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n';
import BarcodeGenerator from './BarcodeGenerator';

describe('BarcodeGenerator', () => {
  beforeEach(async () => {
    // JsBarcode measures label widths with a canvas 2D context, which jsdom
    // does not implement. A minimal stub is enough for the SVG preview.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      font: '',
      measureText: (text: string) => ({ width: text.length * 8 }),
    } as unknown as CanvasRenderingContext2D);
    await i18n.changeLanguage('zh-CN');
  });

  it('renders a barcode for the default content', () => {
    render(<BarcodeGenerator />);

    expect(screen.getByText('条形码生成')).toBeInTheDocument();
    expect(screen.getByText('CODE 128')).toBeInTheDocument();

    const svg = screen.getByRole('img', { name: '条码预览' });
    expect(svg.querySelectorAll('rect').length).toBeGreaterThan(0);
  });

  it('shows an error when the content does not match the format', async () => {
    const user = userEvent.setup();
    render(<BarcodeGenerator />);

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByText('EAN-13'));

    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.type(input, '123');

    expect(
      await screen.findByText('内容不符合 EAN-13 格式要求')
    ).toBeInTheDocument();
  });

  it('switches to English copy', async () => {
    await i18n.changeLanguage('en-US');
    render(<BarcodeGenerator />);

    expect(screen.getByText('Barcode Generator')).toBeInTheDocument();
    expect(screen.getByText('Barcode format')).toBeInTheDocument();
  });
});
