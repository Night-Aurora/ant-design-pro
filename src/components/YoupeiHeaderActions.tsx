import {
  BellOutlined,
  CloudServerOutlined,
  ExperimentOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { history, useAccess, useModel } from '@umijs/max';
import type { MenuProps } from 'antd';
import {
  Badge,
  Button,
  Drawer,
  Dropdown,
  Empty,
  List,
  message,
  Space,
  Spin,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import { fetchSummary, fetchTodos } from '@/services/youpei/api';
import { formatBeijingDateTime } from '@/services/youpei/overview';
import { clearSession } from '@/services/youpei/session';
import type { TodoItem } from '@/services/youpei/types';

export const ModeTagAction: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const mode = initialState?.mode;

  if (mode === 'demo') {
    return (
      <Tooltip title="当前为本地演示模式，刷新页面将重置演示数据，不会写入云端">
        <Tag icon={<ExperimentOutlined />} color="blue" style={{ margin: 0 }}>
          演示模式
        </Tag>
      </Tooltip>
    );
  }

  return (
    <Tooltip title={`已连接云开发网关：${initialState?.apiBase || ''}`}>
      <Tag icon={<CloudServerOutlined />} color="green" style={{ margin: 0 }}>
        正式网关
      </Tag>
    </Tooltip>
  );
};

export const TodosBellAction: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const access = useAccess();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loadingTodos, setLoadingTodos] = useState(false);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [todoCount, setTodoCount] = useState<number>(0);

  const currentUser = initialState?.currentUser;

  const refreshTodoCount = useCallback(async () => {
    if (!currentUser) return;
    try {
      const summary = await fetchSummary();
      const counts = summary?.open_todo_counts ?? {};
      const total = Object.values(counts).reduce((sum, n) => sum + (n || 0), 0);
      setTodoCount(total);
    } catch {
      // ignore background count error
    }
  }, [currentUser]);

  useEffect(() => {
    refreshTodoCount();
  }, [refreshTodoCount]);

  const openTodos = async () => {
    setDrawerOpen(true);
    setLoadingTodos(true);
    try {
      const list = await fetchTodos();
      setTodos(list);
      setTodoCount(list.length);
    } catch (err: any) {
      message.error(err?.message || '待办事项加载失败');
    } finally {
      setLoadingTodos(false);
    }
  };

  return (
    <>
      <Tooltip title="待处理事项">
        <Button
          type="text"
          aria-label="待处理事项"
          onClick={openTodos}
          icon={
            <Badge count={todoCount} size="small" overflowCount={99}>
              <BellOutlined style={{ fontSize: 16 }} />
            </Badge>
          }
        />
      </Tooltip>

      <Drawer
        title="待处理事项"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={460}
        extra={
          <Button size="small" onClick={openTodos} loading={loadingTodos}>
            刷新
          </Button>
        }
      >
        <Spin spinning={loadingTodos}>
          {!todos.length && !loadingTodos ? (
            <Empty description="暂无待处理事项" />
          ) : (
            <List
              dataSource={todos}
              renderItem={(item) => (
                <List.Item
                  actions={
                    access.canOrders && item.type === 'auto_dispatch_failed'
                      ? [
                          <Button
                            key="view"
                            type="link"
                            size="small"
                            onClick={() => {
                              setDrawerOpen(false);
                              history.push(
                                `/orders?orderId=${encodeURIComponent(item.ref_id)}`,
                              );
                            }}
                          >
                            查看工单
                          </Button>,
                        ]
                      : [
                          <Typography.Text
                            key="tip"
                            type="secondary"
                            style={{ fontSize: 12 }}
                          >
                            暂在小程序办理
                          </Typography.Text>,
                        ]
                  }
                >
                  <List.Item.Meta
                    title={item.title}
                    description={`${formatBeijingDateTime(item.created_at)} · ${item.ref_id}`}
                  />
                </List.Item>
              )}
            />
          )}
        </Spin>
      </Drawer>
    </>
  );
};

export const YoupeiAvatarDropdown: React.FC<{ children?: React.ReactNode }> = ({
  children,
}) => {
  const { initialState, setInitialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;

  const handleLogout = () => {
    clearSession();
    setInitialState((prev) => ({
      ...prev,
      currentUser: undefined,
      token: undefined,
      mode: undefined,
    }));
    history.replace('/user/login');
  };

  const menuItems: MenuProps['items'] = [
    {
      key: 'header',
      disabled: true,
      label: (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>
            {currentUser?.username || '管理员'}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {currentUser?.role === 'super_admin' ? '超级管理员' : '运营管理员'}
          </Typography.Text>
        </Space>
      ),
    },
    { type: 'divider' },
    {
      key: 'account',
      icon: <UserOutlined />,
      label: '个人中心 / 账户管理',
    },
    ...(currentUser?.role === 'super_admin'
      ? [
          {
            key: 'operators',
            icon: <SafetyCertificateOutlined />,
            label: '运营管理员与权限',
          },
        ]
      : []),
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
    },
  ];

  return (
    <Dropdown
      placement="bottomRight"
      menu={{
        items: menuItems,
        onClick: ({ key }) => {
          if (key === 'logout') {
            handleLogout();
            return;
          }
          if (key === 'account') {
            history.push('/account');
            return;
          }
          if (key === 'operators') {
            history.push('/system/operators');
          }
        },
      }}
    >
      {children}
    </Dropdown>
  );
};
