import React, { useState } from 'react';
import { Layout, Menu, Button, Avatar, Dropdown, Badge, Popover, List, Input, Space, Divider, Typography } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  DashboardOutlined,
  TeamOutlined,
  PieChartOutlined,
  SettingOutlined,
  UserOutlined,
  BellOutlined,
  LogoutOutlined,
  SunOutlined,
  MoonOutlined,
  FolderOpenOutlined,
  SearchOutlined
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useThemeMode } from '../contexts/ThemeContext';
import { useSocket } from '../contexts/SocketContext';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

export const DashboardLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const { themeMode, toggleTheme } = useThemeMode();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const handleMenuClick = (e: { key: string }) => {
    if (e.key === 'logout') {
      logout().then(() => navigate('/login'));
    } else {
      navigate(e.key);
    }
  };

  // Define Sider Menu Items based on user role
  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: '/leads',
      icon: <FolderOpenOutlined />,
      label: 'Leads',
    },
  ];

  if (user?.role === 'Admin' || user?.role === 'Manager') {
    menuItems.push(
      {
        key: '/team',
        icon: <TeamOutlined />,
        label: 'Team',
      },
      {
        key: '/reports',
        icon: <PieChartOutlined />,
        label: 'Reports',
      }
    );
  }

  menuItems.push(
    {
      key: '/profile',
      icon: <UserOutlined />,
      label: 'My Profile',
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: 'Settings',
    }
  );

  // User Profile Dropdown Menu
  const profileMenu = (
    <Menu onClick={handleMenuClick}>
      <Menu.Item key="/profile" icon={<UserOutlined />}>
        My Profile
      </Menu.Item>
      <Menu.Item key="/settings" icon={<SettingOutlined />}>
        Settings
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item key="logout" icon={<LogoutOutlined />} danger>
        Logout
      </Menu.Item>
    </Menu>
  );

  // Notifications Popover content
  const notificationContent = (
    <div style={{ width: 340 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text strong style={{ fontSize: 16 }}>Notifications</Text>
        {unreadCount > 0 && (
          <Button type="link" size="small" onClick={markAllAsRead}>
            Mark all as read
          </Button>
        )}
      </div>
      <Divider style={{ margin: '8px 0' }} />
      <List
        dataSource={notifications}
        style={{ maxHeight: 320, overflowY: 'auto' }}
        locale={{ emptyText: 'No notifications' }}
        renderItem={(item) => (
          <List.Item
            onClick={() => !item.isRead && markAsRead(item._id)}
            style={{
              cursor: 'pointer',
              padding: '10px 12px',
              backgroundColor: item.isRead ? 'transparent' : 'var(--bg-tertiary)',
              borderRadius: '8px',
              marginBottom: '6px',
              transition: 'background 0.2s',
            }}
          >
            <List.Item.Meta
              title={
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text strong={!item.isRead} style={{ fontSize: '13px' }}>{item.title}</Text>
                  {!item.isRead && <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--danger-color)' }} />}
                </div>
              }
              description={
                <div>
                  <Text type="secondary" style={{ fontSize: '12px' }}>{item.message}</Text>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: 4 }}>
                    {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </div>
              }
            />
          </List.Item>
        )}
      />
    </div>
  );

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <style>{`
        .layout-header {
          padding: 0 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 70px;
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .logo-container {
          height: 70px;
          display: flex;
          align-items: center;
          padding: 0 24px;
          border-bottom: 1px solid var(--border-color);
          overflow: hidden;
        }

        .logo-text {
          font-family: var(--font-heading);
          font-size: 20px;
          font-weight: 800;
          background: linear-gradient(135deg, var(--primary-color) 0%, var(--accent-color) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          white-space: nowrap;
        }

        .search-input {
          width: 260px;
          border-radius: 20px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          color: var(--text-primary);
        }

        @media (max-width: 768px) {
          .search-input {
            display: none;
          }
        }
      `}</style>

      {/* Sidebar Navigation */}
      <Sider trigger={null} collapsible collapsed={collapsed} width={240} className="glass-panel" style={{ borderRight: '1px solid var(--border-color)', position: 'fixed', height: '100vh', left: 0, zIndex: 100 }}>
        <div className="logo-container">
          <div className="logo-text">{collapsed ? 'LF' : 'LeadFlow CRM'}</div>
        </div>
        <Menu
          theme={themeMode}
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ borderRight: 0, marginTop: 12, background: 'transparent' }}
        />
      </Sider>

      {/* Main Container Layout */}
      <Layout style={{ marginLeft: collapsed ? 80 : 240, transition: 'all 0.2s', background: 'var(--bg-primary)' }}>
        {/* Header bar */}
        <Header className="layout-header">
          <Space size="middle">
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: '16px', width: 40, height: 40, color: 'var(--text-primary)' }}
            />
            <Input
              prefix={<SearchOutlined style={{ color: 'var(--text-muted)' }} />}
              placeholder="Global Search Leads..."
              className="search-input"
              onPressEnter={(e) => {
                const val = (e.target as HTMLInputElement).value;
                if (val.trim()) navigate(`/leads?search=${val}`);
              }}
            />
          </Space>

          <Space size="large">
            {/* Theme Toggle Button */}
            <Button
              type="text"
              shape="circle"
              icon={themeMode === 'light' ? <MoonOutlined /> : <SunOutlined />}
              onClick={toggleTheme}
              style={{ color: 'var(--text-primary)', fontSize: 18 }}
            />

            {/* Notification popover */}
            <Popover
              content={notificationContent}
              trigger="click"
              placement="bottomRight"
              overlayClassName="notification-popover"
            >
              <Badge count={unreadCount} overflowCount={99} size="small" style={{ backgroundColor: 'var(--danger-color)' }}>
                <Button
                  type="text"
                  shape="circle"
                  icon={<BellOutlined />}
                  style={{ color: 'var(--text-primary)', fontSize: 18 }}
                />
              </Badge>
            </Popover>

            {/* User Dropdown */}
            <Dropdown overlay={profileMenu} trigger={['click']} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar
                  src={user?.avatar || undefined}
                  icon={!user?.avatar ? <UserOutlined /> : undefined}
                  style={{ backgroundColor: 'var(--primary-color)' }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
                  <Text strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{user?.name}</Text>
                  <Text type="secondary" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{user?.role}</Text>
                </div>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        {/* Content Outlet */}
        <Content style={{ padding: '24px', minHeight: 280, background: 'var(--bg-primary)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};
