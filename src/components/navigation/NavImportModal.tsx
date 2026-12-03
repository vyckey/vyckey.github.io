import React, { useEffect, useState } from 'react';
import {
  Alert,
  Flex,
  Modal,
  Radio,
  Space,
  Typography,
  Upload,
  message,
} from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavStore } from '../../store/navStore';
import {
  NAV_MAX_FILE_SIZE,
  NAV_MAX_ITEMS,
  parseNavFile,
  type NavImportMode,
  type NavImportResult,
} from '../../utils/nav';

const { Text } = Typography;

const IMPORT_ERROR_KEYS = {
  json: 'navigation.importErrors.json',
  shape: 'navigation.importErrors.shape',
  tooMany: 'navigation.importErrors.tooMany',
} as const;

async function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

interface NavImportModalProps {
  open: boolean;
  onClose: () => void;
}

const NavImportModal: React.FC<NavImportModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation();
  const importItems = useNavStore(state => state.importItems);
  const [preview, setPreview] = useState<NavImportResult | null>(null);
  const [fileName, setFileName] = useState('');
  const [mode, setMode] = useState<NavImportMode>('merge');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setPreview(null);
      setFileName('');
      setMode('merge');
      setError(null);
    }
  }, [open]);

  async function handleFile(file: File) {
    setPreview(null);
    setError(null);
    setFileName(file.name);

    if (file.size > NAV_MAX_FILE_SIZE) {
      setError(t('navigation.importTooLarge'));
      return;
    }

    try {
      const text = await readFileText(file);
      const result = parseNavFile(text);

      if (result.errors.length > 0) {
        const code = result.errors[0];
        setError(
          code === 'tooMany'
            ? t('navigation.importErrors.tooMany', { max: NAV_MAX_ITEMS })
            : t(IMPORT_ERROR_KEYS[code])
        );
        return;
      }

      if (result.items.length === 0) {
        setError(t('navigation.importEmpty'));
        return;
      }

      setPreview(result);
    } catch {
      setError(t('navigation.importFailed'));
    }
  }

  function handleConfirm() {
    if (!preview) {
      return;
    }

    const result = importItems(preview.items, mode);
    message.success(t('navigation.importSuccess', { count: result.added }));
    onClose();
  }

  return (
    <Modal
      open={open}
      title={t('navigation.importTitle')}
      onCancel={onClose}
      onOk={handleConfirm}
      okText={t('navigation.importConfirm')}
      cancelText={t('common.cancel')}
      okButtonProps={{ disabled: !preview }}
      width={560}>
      <Flex vertical gap={16}>
        <Upload.Dragger
          accept=".json,application/json"
          maxCount={1}
          showUploadList={false}
          beforeUpload={file => {
            void handleFile(file);
            return false;
          }}>
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">{t('navigation.importDrop')}</p>
          <p className="ant-upload-hint">{t('navigation.importHint')}</p>
        </Upload.Dragger>

        {fileName && <Text type="secondary">{fileName}</Text>}

        {error && <Alert type="error" showIcon title={error} />}

        {preview && (
          <Flex vertical gap={12}>
            <Flex vertical gap={4}>
              <Text>
                {t('navigation.importTotal')}: {preview.total}
              </Text>
              <Text>
                {t('navigation.importValid')}: {preview.items.length}
              </Text>
              <Text>
                {t('navigation.importDuplicates')}: {preview.duplicates}
              </Text>
              <Text>
                {t('navigation.importInvalid')}: {preview.invalid}
              </Text>
            </Flex>

            <Radio.Group
              value={mode}
              onChange={event => setMode(event.target.value as NavImportMode)}>
              <Space direction="vertical">
                <Radio value="merge">{t('navigation.merge')}</Radio>
                <Radio value="replace">{t('navigation.replace')}</Radio>
              </Space>
            </Radio.Group>
          </Flex>
        )}
      </Flex>
    </Modal>
  );
};

export default NavImportModal;
