import React, { useEffect, useState } from 'react';
import { Input, Modal, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { NAV_MAX_TITLE } from '../../utils/nav';

const { Text } = Typography;

interface NavGroupModalProps {
  open: boolean;
  groups: string[];
  onCancel: () => void;
  onSubmit: (name: string) => void;
}

const NavGroupModal: React.FC<NavGroupModalProps> = ({
  open,
  groups,
  onCancel,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValue('');
      setError(null);
    }
  }, [open]);

  function handleOk() {
    const name = value.trim();

    if (!name) {
      setError(t('navigation.groupNameRequired'));
      return;
    }

    if (groups.includes(name)) {
      setError(t('navigation.groupExists'));
      return;
    }

    onSubmit(name);
  }

  return (
    <Modal
      open={open}
      title={t('navigation.newGroup')}
      onCancel={onCancel}
      onOk={handleOk}
      okText={t('navigation.createGroup')}
      cancelText={t('common.cancel')}
      width={420}>
      <Input
        autoFocus
        value={value}
        maxLength={NAV_MAX_TITLE}
        status={error ? 'error' : undefined}
        placeholder={t('navigation.groupNamePlaceholder')}
        onChange={event => {
          setValue(event.target.value);
          setError(null);
        }}
        onPressEnter={handleOk}
      />
      {error && (
        <Text type="danger" className="nav-group-error">
          {error}
        </Text>
      )}
    </Modal>
  );
};

export default NavGroupModal;
