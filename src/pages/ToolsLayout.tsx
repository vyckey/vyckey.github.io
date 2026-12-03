import React, { useMemo } from 'react';
import { AppstoreOutlined } from '@ant-design/icons';
import { Button, Layout, Menu, MenuProps, theme } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ThemeSwitcher from '../components/ThemeSwitcher';
import HomeButton from '../components/HomeButton';
import { useTools } from '../config/tools';

const { Header, Content, Footer } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

const ToolsLayout: React.FC = () => {
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const { t } = useTranslation();
  const { tools, menuGroups } = useTools();
  const navigate = useNavigate();
  const location = useLocation();
  const isIndex =
    location.pathname === '/tools' || location.pathname === '/tools/';

  // First level: tool categories. Second level: the tools inside each category.
  const menuItems = useMemo<MenuItem[]>(
    () =>
      menuGroups.map(group => ({
        key: `category:${group.category}`,
        label: group.categoryLabel,
        icon: group.icon,
        children: group.items.map(tool => ({
          key: tool.key,
          label: tool.label,
          icon: tool.icon,
        })),
      })),
    [menuGroups]
  );

  // Select the leaf tool by its registered path, so trailing slashes and
  // future query strings do not break the highlight.
  const selectedKey = useMemo(() => {
    const pathname = location.pathname.replace(/\/+$/, '');
    return tools.find(tool => tool.path === pathname)?.key ?? '';
  }, [location.pathname, tools]);

  const onClickMenu: MenuProps['onClick'] = ({ key }) => {
    // Category entries only expand their dropdown; only tool leaves navigate.
    if (key.startsWith('category:')) {
      return;
    }

    navigate(`/tools/${key}`);
  };

  return (
    <Layout>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '0 8px 0 0',
          background: colorBgContainer,
        }}>
        <HomeButton showLabel style={{ flexShrink: 0, marginLeft: 8 }} />
        <Button
          type={isIndex ? 'primary' : 'text'}
          icon={<AppstoreOutlined />}
          style={{ flexShrink: 0, marginLeft: 0, marginRight: 8 }}
          onClick={() => navigate('/tools')}>
          {t('layout.allTools')}
        </Button>
        <Menu
          theme="light"
          mode="horizontal"
          selectedKeys={selectedKey ? [selectedKey] : []}
          style={{ flex: 1, minWidth: 0, borderBottom: 'none' }}
          items={menuItems}
          onClick={onClickMenu}
        />
        <ThemeSwitcher style={{ flexShrink: 0 }} />
        <LanguageSwitcher style={{ flexShrink: 0, marginRight: 8 }} />
      </Header>
      <Layout>
        <Content
          style={{
            padding: 24,
            margin: 0,
            minHeight: 800,
            background: colorBgContainer,
            borderRadius: borderRadiusLG,
            textAlign: 'left',
          }}>
          {/* 渲染当前激活的路由组件 */}
          <Outlet />
        </Content>
      </Layout>

      <Footer style={{ textAlign: 'center' }}>
        Developer Tools ©{new Date().getFullYear()} Created by Vyckey
      </Footer>
    </Layout>
  );
};

export default ToolsLayout;
