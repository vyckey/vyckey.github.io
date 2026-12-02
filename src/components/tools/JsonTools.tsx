import React, { useState, useRef, useEffect } from 'react';
import {
  Button,
  Flex,
  Input,
  message,
  Select,
  Switch,
  Tabs,
  theme as antdTheme,
} from 'antd';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { Splitter } from 'antd';
import ReactJsonImport, {
  InteractionProps,
  OnSelectProps,
  ThemeKeys,
} from 'react-json-view';
import { DownloadOutlined, SortAscendingOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

// react-json-view ships a UMD bundle that assigns `module.exports.default` at
// runtime, which Vite's dependency optimizer cannot detect. The default import
// is therefore `{ default: Component }` in dev, while other bundlers and the
// production build may hand back the component directly. Normalize both shapes.
const ReactJson =
  (ReactJsonImport as unknown as { default?: typeof ReactJsonImport })
    .default ?? ReactJsonImport;

interface JsonViewerProps {
  initialData?: object;
}

const jsonThemes = [
  'apathy',
  'apathy:inverted',
  'ashes',
  'bespin',
  'brewer',
  'bright:inverted',
  'bright',
  'chalk',
  'codeschool',
  'colors',
  'eighties',
  'embers',
  'flat',
  'google',
  'grayscale',
  'grayscale:inverted',
  'greenscreen',
  'harmonic',
  'hopscotch',
  'isotope',
  'marrakesh',
  'mocha',
  'monokai',
  'ocean',
  'paraiso',
  'pop',
  'railscasts',
  'rjv-default',
  'shapeshifter',
  'shapeshifter:inverted',
  'solarized',
  'summerfruit',
  'summerfruit:inverted',
  'threezerotwofour',
  'tomorrow',
  'tube',
  'twilight',
];

const JsonViewer: React.FC<JsonViewerProps> = ({ initialData }) => {
  const { t } = useTranslation();
  const {
    token: { colorFillTertiary, colorBorderSecondary, colorTextTertiary },
  } = antdTheme.useToken();
  const [textValue, setTextValue] = useState('');
  const [jsonValue, setJsonValue] = useState<object>(initialData || {});
  const [cachedJsonValue, setCachedJsonValue] = useState<object | undefined>(
    undefined
  );
  const [indentWidth, setIndentWidth] = useState<number>(2);
  const [isSortKeys, setIsSortKeys] = useState<boolean>(false);
  const [theme, setTheme] = useState<ThemeKeys>('rjv-default');
  const [collapsed, setCollapsed] = useState<boolean | number>(false);
  const [enableEditing, setEnableEditing] = useState<boolean>(true);
  const jsonViewRef = useRef<HTMLDivElement>(null);
  const textAreaRef = useRef<TextAreaRef>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  // Initialize with sample data if no initialData provided
  useEffect(() => {
    if (!initialData) {
      const sampleData = {
        name: 'Vyckey',
        email: 'vyckey@qq.com',
        avatar: 'https://vyckey.github.io/avatar.jpg',
        website: 'https://vyckey.github.io',
        address: {
          city: 'Shanghai',
          country: 'China',
        },
        hobbies: ['reading', 'coding'],
        isActive: true,
      };
      setJsonValue(sampleData);
      setTextValue(JSON.stringify(sampleData, null, indentWidth));
    } else {
      setTextValue(JSON.stringify(initialData, null, indentWidth));
    }
  }, [initialData]);

  // Synchronize scrolling between textarea and line numbers
  useEffect(() => {
    const textAreaElement = textAreaRef.current?.resizableTextArea?.textArea;
    const lineNumbersElement = lineNumbersRef.current;

    if (textAreaElement && lineNumbersElement) {
      // Get computed styles to match line heights
      const computedStyle = window.getComputedStyle(textAreaElement);
      const lineHeight = computedStyle.lineHeight;
      const fontSize = computedStyle.fontSize;
      const fontFamily = computedStyle.fontFamily;
      const paddingTop = computedStyle.paddingTop;

      // Apply the same styles to line numbers
      if (lineNumbersElement) {
        lineNumbersElement.style.lineHeight = lineHeight;
        lineNumbersElement.style.fontSize = fontSize;
        lineNumbersElement.style.fontFamily = fontFamily;
        lineNumbersElement.style.paddingTop = paddingTop;
      }

      const handleScroll = () => {
        lineNumbersElement.scrollTop = textAreaElement.scrollTop;
      };

      textAreaElement.addEventListener('scroll', handleScroll);

      return () => {
        textAreaElement.removeEventListener('scroll', handleScroll);
      };
    }
  }, [textValue]);

  type JsonParseResult = { ok: true; value: unknown } | { ok: false };

  function parseJson(text: string): JsonParseResult {
    try {
      return { ok: true, value: JSON.parse(text) };
    } catch (e) {
      console.log('parse json fail', e);
      message.error(t('json.parseFailed', { message: String(e) }));
      return { ok: false };
    }
  }

  const handleFormat = (indent: number) => {
    const result = parseJson(textValue);
    if (result.ok) {
      setTextValue(JSON.stringify(result.value, null, indent));
    }
  };

  const handleCompress = () => {
    const result = parseJson(textValue);
    if (result.ok) {
      setTextValue(JSON.stringify(result.value));
    }
  };

  const handleValidate = () => {
    if (parseJson(textValue).ok) {
      message.success(t('json.valid'));
    }
  };

  const handleParse = () => {
    const result = parseJson(textValue);
    if (!result.ok) {
      return;
    }

    if (result.value === null || typeof result.value !== 'object') {
      message.warning(t('json.objectOnly'));
      return;
    }

    setJsonValue(result.value as object);
  };

  const handleStringify = () => {
    setTextValue(JSON.stringify(jsonValue, null, indentWidth));
  };

  function applyViewerValue(value: object) {
    setJsonValue(value);
    setTextValue(JSON.stringify(value, null, indentWidth));
    if (isSortKeys) {
      // Keep edits when sorting is turned off later.
      setCachedJsonValue(undefined);
    }
  }

  const handleEdit = (edit: InteractionProps) => {
    if (enableEditing) {
      applyViewerValue(edit.updated_src);
      return true;
    }
    return false;
  };

  const handleAdd = (add: InteractionProps) => {
    if (enableEditing) {
      applyViewerValue(add.updated_src);
      return true;
    }
    return false;
  };

  const handleDelete = (del: InteractionProps) => {
    if (enableEditing) {
      applyViewerValue(del.updated_src);
      return true;
    }
    return false;
  };

  function sortKeys(obj: unknown): unknown {
    if (Array.isArray(obj)) {
      return obj.map(item => sortKeys(item));
    } else if (obj !== null && typeof obj === 'object') {
      const o = obj as Record<string, unknown>;
      const sortedObj: Record<string, unknown> = {};
      Object.keys(o)
        .sort()
        .forEach(key => {
          sortedObj[key] = sortKeys(o[key]);
        });
      return sortedObj;
    }
    return obj;
  }

  const handleSortKeys = (nextSortKeys: boolean) => {
    setIsSortKeys(nextSortKeys);

    if (nextSortKeys) {
      setCachedJsonValue(jsonValue);
      const sortedObj = sortKeys(jsonValue) as object;
      setJsonValue(sortedObj);
      setTextValue(JSON.stringify(sortedObj, null, indentWidth));
    } else if (cachedJsonValue) {
      setJsonValue(cachedJsonValue);
      setTextValue(JSON.stringify(cachedJsonValue, null, indentWidth));
      setCachedJsonValue(undefined);
    }
  };

  const handleSelect = (select: OnSelectProps) => {
    console.log('Selected:', select);
    // Handle selection if needed
  };

  const handleExport = () => {
    const result = parseJson(textValue);
    if (!result.ok) {
      return;
    }

    try {
      const blob = new Blob([JSON.stringify(result.value, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'data.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      message.error(t('json.exportFailed', { message: errorMessage }));
    }
  };

  return (
    <>
      <Flex gap="small" wrap align="center">
        <Select
          showSearch={true}
          defaultValue={theme}
          options={jsonThemes.map(theme => ({
            label: t('json.themePrefix', { theme }),
            value: theme,
          }))}
          style={{ width: 160, textAlign: 'left' }}
          onChange={value => setTheme(value as ThemeKeys)}
        />
        <Button onClick={handleValidate}>{t('json.validate')}</Button>
        <Select
          defaultValue={2}
          options={[2, 4, 8].map(width => ({
            label: t('json.format', { width }),
            value: width,
          }))}
          onChange={(val: number) => handleFormat(val)}
        />
        <Button onClick={handleCompress}>{t('json.compress')}</Button>
        <Button type="primary" onClick={handleParse}>
          {t('json.parse')}
        </Button>
        <Button onClick={handleStringify}>{t('json.stringify')}</Button>
        <Select
          defaultValue={indentWidth}
          options={[2, 4, 8].map(width => ({
            label: t('json.indent', { width }),
            value: width,
          }))}
          onChange={(val: number) => setIndentWidth(val)}
        />
        <Select
          defaultValue={collapsed}
          value={collapsed}
          options={
            [
              { label: t('json.expandAll'), value: false },
              { label: t('json.collapseAll'), value: true },
              ...Array.from({ length: 5 }, (_, i) => ({
                label: t('json.collapseTo', { depth: i + 1 }),
                value: i + 1,
              })),
            ] as { label: string; value: boolean | number }[]
          }
          onChange={(val: boolean | number) => setCollapsed(val)}
          style={{ width: 120 }}
        />
        <Button
          icon={<SortAscendingOutlined />}
          onClick={() => handleSortKeys(!isSortKeys)}>
          {isSortKeys ? t('json.cancelSort') : t('json.sort')}
        </Button>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span style={{ marginRight: 8 }}>{t('json.edit')}</span>
          <Switch checked={enableEditing} onChange={setEnableEditing} />
        </div>
        <Button icon={<DownloadOutlined />} onClick={handleExport}>
          {t('json.exportFile')}
        </Button>
      </Flex>
      <Splitter
        style={{
          minHeight: 600,
          boxShadow: '0 0 10px rgba(0, 0, 0, 0.1)',
          marginTop: 16,
        }}>
        <Splitter.Panel defaultSize="40%" min="20%" max="70%">
          <div style={{ display: 'flex', height: '100%' }}>
            {/* Line numbers */}
            <div
              ref={lineNumbersRef}
              style={{
                width: '40px',
                backgroundColor: colorFillTertiary,
                borderRight: `1px solid ${colorBorderSecondary}`,
                textAlign: 'right',
                color: colorTextTertiary,
                overflow: 'hidden',
                userSelect: 'none',
              }}>
              {textValue ? (
                textValue.split('\n').map((_, index) => (
                  <div key={index} style={{ padding: '0 4px' }}>
                    {index + 1}
                  </div>
                ))
              ) : (
                <div style={{ padding: '0 4px' }}>1</div>
              )}
            </div>
            {/* Text area */}
            <Input.TextArea
              ref={textAreaRef}
              value={textValue}
              placeholder={t('json.placeholder')}
              style={{
                whiteSpace: 'nowrap',
                overflowX: 'auto',
                height: '100%',
                resize: 'none',
                borderLeft: 'none',
                borderRadius: '0 6px 6px 0',
              }}
              onChange={e => {
                setTextValue(e.target.value);
              }}
            />
          </div>
        </Splitter.Panel>
        <Splitter.Panel>
          <div ref={jsonViewRef} style={{ height: '100%', overflow: 'auto' }}>
            <ReactJson
              src={jsonValue}
              theme={theme}
              indentWidth={indentWidth}
              sortKeys={isSortKeys}
              collapsed={collapsed}
              iconStyle="square"
              displayDataTypes={false}
              style={{ textAlign: 'left', height: '100%' }}
              onEdit={handleEdit}
              onAdd={handleAdd}
              onDelete={handleDelete}
              onSelect={handleSelect}
              name={false}
            />
          </div>
        </Splitter.Panel>
      </Splitter>
    </>
  );
};

export default function JsonTools() {
  const { t } = useTranslation();

  return (
    <>
      <Tabs
        type="card"
        items={[
          {
            key: 'json_view',
            label: t('json.tab'),
            children: <JsonViewer />,
          },
        ]}
      />
    </>
  );
}
