import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  ColorPicker,
  Flex,
  Input,
  Select,
  Slider,
  Switch,
  Typography,
  message,
} from 'antd';
import { useTranslation } from 'react-i18next';
import JsBarcode from 'jsbarcode';

const { Text } = Typography;

type BarcodeFormat =
  | 'CODE128'
  | 'CODE39'
  | 'CODE93'
  | 'EAN13'
  | 'EAN8'
  | 'UPC'
  | 'ITF14'
  | 'MSI'
  | 'pharmacode'
  | 'codabar';

const FORMATS: { value: BarcodeFormat; label: string }[] = [
  { value: 'CODE128', label: 'CODE 128' },
  { value: 'CODE39', label: 'CODE 39' },
  { value: 'CODE93', label: 'CODE 93' },
  { value: 'EAN13', label: 'EAN-13' },
  { value: 'EAN8', label: 'EAN-8' },
  { value: 'UPC', label: 'UPC-A' },
  { value: 'ITF14', label: 'ITF-14' },
  { value: 'MSI', label: 'MSI' },
  { value: 'pharmacode', label: 'Pharmacode' },
  { value: 'codabar', label: 'Codabar' },
];

const HINT_KEYS = {
  CODE128: 'barcode.hints.CODE128',
  CODE39: 'barcode.hints.CODE39',
  CODE93: 'barcode.hints.CODE93',
  EAN13: 'barcode.hints.EAN13',
  EAN8: 'barcode.hints.EAN8',
  UPC: 'barcode.hints.UPC',
  ITF14: 'barcode.hints.ITF14',
  MSI: 'barcode.hints.MSI',
  pharmacode: 'barcode.hints.pharmacode',
  codabar: 'barcode.hints.codabar',
} as const;

const DEFAULT_VALUE = '123456789012';

function doDownload(url: string, fileName: string, revoke = false) {
  const a = document.createElement('a');
  a.download = fileName;
  a.href = url;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  if (revoke) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

const BarcodeGenerator: React.FC = () => {
  const { t } = useTranslation();
  const svgRef = useRef<SVGSVGElement>(null);

  const [value, setValue] = useState(DEFAULT_VALUE);
  const [format, setFormat] = useState<BarcodeFormat>('CODE128');
  const [barWidth, setBarWidth] = useState(2);
  const [height, setHeight] = useState(100);
  const [displayValue, setDisplayValue] = useState(true);
  const [fontSize, setFontSize] = useState(16);
  const [margin, setMargin] = useState(10);
  const [background, setBackground] = useState('#ffffff');
  const [lineColor, setLineColor] = useState('#000000');
  const [invalid, setInvalid] = useState(false);

  const hint = t(HINT_KEYS[format]);
  const isEmpty = value.trim().length === 0;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }

    svg.innerHTML = '';
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.removeAttribute('viewBox');

    if (!value.trim()) {
      setInvalid(false);
      return;
    }

    try {
      JsBarcode(svg, value, {
        format,
        width: barWidth,
        height,
        displayValue,
        fontSize,
        margin,
        background,
        lineColor,
      });
      setInvalid(false);
    } catch {
      setInvalid(true);
    }
  }, [
    value,
    format,
    barWidth,
    height,
    displayValue,
    fontSize,
    margin,
    background,
    lineColor,
  ]);

  function reset() {
    setValue(DEFAULT_VALUE);
    setFormat('CODE128');
    setBarWidth(2);
    setHeight(100);
    setDisplayValue(true);
    setFontSize(16);
    setMargin(10);
    setBackground('#ffffff');
    setLineColor('#000000');
  }

  function downloadSvg() {
    const svg = svgRef.current;
    if (!svg || invalid || isEmpty) {
      message.error(t('barcode.noSvg'));
      return;
    }

    try {
      const data = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([data], {
        type: 'image/svg+xml;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      doDownload(url, `barcode-${format}.svg`, true);
    } catch (err) {
      console.error('download barcode svg fail', err);
      message.error(t('barcode.saveFailed'));
    }
  }

  function downloadPng() {
    if (invalid || isEmpty) {
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      JsBarcode(canvas, value, {
        format,
        width: barWidth,
        height,
        displayValue,
        fontSize,
        margin,
        background,
        lineColor,
      });
      const url = canvas.toDataURL('image/png');
      doDownload(url, `barcode-${format}.png`);
    } catch (err) {
      console.error('download barcode png fail', err);
      message.error(t('barcode.saveFailed'));
    }
  }

  return (
    <>
      <h1>{t('barcode.title')}</h1>
      <Flex wrap gap={24} align="flex-start">
        <Flex
          vertical
          gap={14}
          style={{ flex: '1 1 340px', minWidth: 260, maxWidth: 520 }}>
          <Flex vertical gap={4}>
            <Text strong>{t('barcode.format')}</Text>
            <Select
              value={format}
              onChange={value => setFormat(value as BarcodeFormat)}
              options={FORMATS}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {hint}
            </Text>
          </Flex>

          <Flex vertical gap={4}>
            <Text strong>{t('barcode.input')}</Text>
            <Input
              value={value}
              onChange={event => setValue(event.target.value)}
              allowClear
              placeholder={t('barcode.inputPlaceholder')}
            />
          </Flex>

          <Flex vertical gap={4}>
            <Flex justify="space-between">
              <Text strong>{t('barcode.width')}</Text>
              <Text type="secondary">{barWidth}px</Text>
            </Flex>
            <Slider
              min={1}
              max={4}
              step={1}
              value={barWidth}
              onChange={setBarWidth}
            />
          </Flex>

          <Flex vertical gap={4}>
            <Flex justify="space-between">
              <Text strong>{t('barcode.height')}</Text>
              <Text type="secondary">{height}px</Text>
            </Flex>
            <Slider
              min={40}
              max={200}
              step={10}
              value={height}
              onChange={setHeight}
            />
          </Flex>

          <Flex justify="space-between" align="center">
            <Text strong>{t('barcode.displayValue')}</Text>
            <Switch checked={displayValue} onChange={setDisplayValue} />
          </Flex>

          <Flex vertical gap={4}>
            <Flex justify="space-between">
              <Text strong>{t('barcode.fontSize')}</Text>
              <Text type="secondary">{fontSize}px</Text>
            </Flex>
            <Slider
              min={8}
              max={32}
              step={1}
              value={fontSize}
              disabled={!displayValue}
              onChange={setFontSize}
            />
          </Flex>

          <Flex vertical gap={4}>
            <Flex justify="space-between">
              <Text strong>{t('barcode.margin')}</Text>
              <Text type="secondary">{margin}px</Text>
            </Flex>
            <Slider
              min={0}
              max={40}
              step={5}
              value={margin}
              onChange={setMargin}
            />
          </Flex>

          <Flex wrap gap={24}>
            <Flex vertical gap={4}>
              <Text strong>{t('barcode.lineColor')}</Text>
              <ColorPicker
                value={lineColor}
                showText
                onChange={color => setLineColor(color.toHexString())}
              />
            </Flex>
            <Flex vertical gap={4}>
              <Text strong>{t('barcode.background')}</Text>
              <ColorPicker
                value={background}
                showText
                onChange={color => setBackground(color.toHexString())}
              />
            </Flex>
          </Flex>

          <Flex>
            <Button onClick={reset}>{t('common.reset')}</Button>
          </Flex>
        </Flex>

        <Card
          size="small"
          title={t('barcode.preview')}
          style={{ flex: '1 1 340px', minWidth: 260 }}>
          {invalid && (
            <Alert
              type="error"
              showIcon
              title={t('barcode.invalidInput', {
                format: FORMATS.find(item => item.value === format)?.label,
              })}
              style={{ marginBottom: 12, textAlign: 'left' }}
            />
          )}

          <div style={{ overflowX: 'auto', padding: 8, textAlign: 'center' }}>
            <svg
              ref={svgRef}
              role="img"
              aria-label={t('barcode.preview')}
              style={{
                display: invalid || isEmpty ? 'none' : 'block',
                maxWidth: '100%',
                height: 'auto',
                margin: '0 auto',
              }}
            />
          </div>

          {isEmpty && <Text type="secondary">{t('barcode.empty')}</Text>}

          <Flex gap={8} justify="center" style={{ marginTop: 16 }}>
            <Button
              type="primary"
              disabled={invalid || isEmpty}
              onClick={downloadPng}>
              {t('barcode.savePng')}
            </Button>
            <Button disabled={invalid || isEmpty} onClick={downloadSvg}>
              {t('barcode.saveSvg')}
            </Button>
          </Flex>
        </Card>
      </Flex>
    </>
  );
};

export default BarcodeGenerator;
