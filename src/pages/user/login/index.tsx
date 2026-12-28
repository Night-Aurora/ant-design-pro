import {
  ApiOutlined,
  ExperimentOutlined,
  LockOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { history, useModel } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Divider,
  Form,
  Input,
  message,
  Space,
  Typography,
} from 'antd';
import React, { useEffect, useState } from 'react';
import { adminLogin, demoLogin } from '@/services/youpei/api';
import { resetDemoStore } from '@/services/youpei/demoStore';
import {
  getDefaultApiBase,
  getRedirectFromSearch,
  saveApiBase,
  saveSession,
} from '@/services/youpei/session';

const LoginPage: React.FC = () => {
  const { initialState, setInitialState } = useModel('@@initialState');
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string>('');

  const redirectTarget = getRedirectFromSearch(history.location.search);

  useEffect(() => {
    if (initialState?.currentUser) {
      history.replace(redirectTarget || '/overview');
    }
  }, [initialState?.currentUser, redirectTarget]);

  const finishLogin = (
    mode: 'api' | 'demo',
    apiBase: string,
    token: string,
    admin: NonNullable<typeof initialState>['currentUser'],
  ) => {
    if (!admin) return;
    saveSession({ mode, apiBase, token, admin });
    setInitialState((prev) => ({
      ...prev,
      mode,
      apiBase,
      token,
      currentUser: admin,
    }));
    history.replace(redirectTarget || '/overview');
  };

  const handleApiLogin = async (values: {
    apiBase: string;
    username: string;
    password: string;
  }) => {
    setErrorText('');
    const normalizedBase = values.apiBase.trim().replace(/\/+$/, '');
    saveApiBase(normalizedBase);
    setSubmitting(true);
    try {
      const { token, admin } = await adminLogin(
        normalizedBase,
        values.username.trim(),
        values.password,
      );
      message.success(`欢迎回来，${admin.username}`);
      finishLogin('api', normalizedBase, token, admin);
    } catch (err: any) {
      setErrorText(err?.message || '登录失败，请检查账号、密码及网关地址');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = () => {
    resetDemoStore();
    const { token, admin } = demoLogin();
    message.info('已进入本地演示模式，刷新或重新进入将重置演示数据');
    finishLogin('demo', '', token, admin);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background:
          'linear-gradient(135deg, #f0f5ff 0%, #f8fafc 50%, #eef2ff 100%)',
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: 440,
          borderRadius: 16,
          boxShadow: '0 12px 36px rgba(15, 23, 42, 0.08)',
        }}
        styles={{ body: { padding: '36px 32px 28px' } }}
      >
        <Space
          direction="vertical"
          size={6}
          style={{ width: '100%', textAlign: 'center', marginBottom: 24 }}
        >
          <img
            src="./logo.svg"
            alt="优配空调维修"
            style={{ width: 44, height: 44, marginBottom: 4 }}
          />
          <Typography.Title level={3} style={{ margin: 0 }}>
            优配空调维修运营后台
          </Typography.Title>
          <Typography.Text type="secondary">
            单位空调报修、保养、派工与运营管理平台
          </Typography.Text>
        </Space>

        {redirectTarget && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="登录成功后将自动返回之前的页面"
          />
        )}

        {errorText && (
          <Alert
            type="error"
            showIcon
            message={errorText}
            style={{ marginBottom: 16 }}
          />
        )}

        <Form
          form={form}
          layout="vertical"
          size="large"
          initialValues={{
            apiBase: getDefaultApiBase(),
          }}
          onFinish={handleApiLogin}
        >
          <Form.Item
            name="apiBase"
            label="云开发 HTTP 网关地址"
            rules={[
              { required: true, message: '请输入云开发网关地址（含 /api）' },
              {
                pattern: /^https?:\/\/.+/,
                message: '请以 http:// 或 https:// 开头',
              },
            ]}
            extra="示例：https://<环境域名>/api（登录成功后会自动记住）"
          >
            <Input
              prefix={<ApiOutlined />}
              placeholder="https://your-env.service.tcloudbase.com/api"
              allowClear
            />
          </Form.Item>

          <Form.Item
            name="username"
            label="管理员账号"
            rules={[{ required: true, message: '请输入管理员账号' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="请输入启用的后台账号"
              autoComplete="username"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="登录密码"
            rules={[{ required: true, message: '请输入登录密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入密码"
              autoComplete="current-password"
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 12 }}>
            <Button type="primary" htmlType="submit" block loading={submitting}>
              登录正式后台
            </Button>
          </Form.Item>
        </Form>

        <Divider plain style={{ margin: '16px 0' }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            无网关环境可先预览
          </Typography.Text>
        </Divider>

        <Button
          block
          size="large"
          icon={<ExperimentOutlined />}
          onClick={handleDemoLogin}
        >
          进入本地演示模式（样例数据）
        </Button>
      </Card>
    </div>
  );
};

export default LoginPage;
