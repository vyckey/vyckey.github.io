import React, { useEffect, useState } from 'react';
import { AutoComplete, Form, Input, Modal, Switch } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  NAV_MAX_DESCRIPTION,
  NAV_MAX_TITLE,
  normalizeNavUrl,
  type NavIcon,
  type NavItem,
  type NavItemInput,
} from '../../utils/nav';
import NavIconPicker from './NavIconPicker';

interface NavFormValues {
  title: string;
  url: string;
  description?: string;
  group?: string;
  pinned?: boolean;
}

interface NavEditorModalProps {
  open: boolean;
  item: NavItem | null;
  defaultGroup?: string;
  groups: string[];
  onCancel: () => void;
  onSubmit: (input: NavItemInput) => void;
}

const NavEditorModal: React.FC<NavEditorModalProps> = ({
  open,
  item,
  defaultGroup,
  groups,
  onCancel,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<NavFormValues>();
  const title = Form.useWatch('title', form) ?? '';
  const [icon, setIcon] = useState<NavIcon>({ type: 'letter' });

  useEffect(() => {
    if (!open) {
      return;
    }

    if (item) {
      form.setFieldsValue({
        title: item.title,
        url: item.url,
        description: item.description,
        group: item.group,
        pinned: item.pinned,
      });
      setIcon(item.icon);
      return;
    }

    form.resetFields();
    form.setFieldsValue({ pinned: false, group: defaultGroup });
    setIcon({ type: 'letter' });
  }, [defaultGroup, form, item, open]);

  function handleOk() {
    form
      .validateFields()
      .then(values => {
        const normalized = normalizeNavUrl(values.url);
        if (!('url' in normalized)) {
          return;
        }

        onSubmit({
          title: values.title,
          url: normalized.url,
          icon,
          description: values.description,
          group: values.group,
          pinned: values.pinned,
        });
      })
      .catch(() => {
        // antd renders the validation errors under the fields.
      });
  }

  return (
    <Modal
      open={open}
      title={item ? t('navigation.editTitle') : t('navigation.addTitle')}
      onCancel={onCancel}
      onOk={handleOk}
      okText={t('common.save')}
      cancelText={t('common.cancel')}
      width={640}>
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="title"
          label={t('navigation.fields.title')}
          rules={[
            {
              required: true,
              whitespace: true,
              message: t('navigation.titleRequired'),
            },
            {
              max: NAV_MAX_TITLE,
              message: t('navigation.titleTooLong', { max: NAV_MAX_TITLE }),
            },
          ]}>
          <Input
            maxLength={NAV_MAX_TITLE}
            placeholder={t('navigation.titlePlaceholder')}
          />
        </Form.Item>

        <Form.Item
          name="url"
          label={t('navigation.fields.url')}
          rules={[
            { required: true, message: t('navigation.urlRequired') },
            {
              validator: async (_, value: string) => {
                const normalized = normalizeNavUrl(value ?? '');
                if ('error' in normalized) {
                  throw new Error(
                    normalized.error === 'empty'
                      ? t('navigation.urlRequired')
                      : t('navigation.invalidUrl')
                  );
                }
              },
            },
          ]}>
          <Input placeholder="https://example.com" />
        </Form.Item>

        <Form.Item label={t('navigation.fields.icon')}>
          <NavIconPicker
            value={icon}
            title={title}
            onChange={nextIcon => setIcon(nextIcon)}
          />
        </Form.Item>

        <Form.Item
          name="description"
          label={t('navigation.fields.description')}>
          <Input.TextArea
            rows={2}
            maxLength={NAV_MAX_DESCRIPTION}
            showCount
            placeholder={t('navigation.descriptionPlaceholder')}
          />
        </Form.Item>

        <Form.Item name="group" label={t('navigation.fields.group')}>
          <AutoComplete
            allowClear
            options={groups.map(group => ({ value: group }))}
            placeholder={t('navigation.groupPlaceholder')}
            filterOption={(inputValue, option) =>
              (option?.value ?? '')
                .toLowerCase()
                .includes(inputValue.toLowerCase())
            }
          />
        </Form.Item>

        <Form.Item
          name="pinned"
          label={t('navigation.fields.pinned')}
          valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default NavEditorModal;
