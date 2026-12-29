import {
  LogoutOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { history, useAccess, useModel } from '@umijs/max';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  message,
  Popconfirm,
  Row,
  Space,
  Tag,
  Typography,
} from 'antd';
import React, { useState } from 'react';
import { changeOperator } from '@/services/youpei/api';
import {
  PERMISSION_LABELS,
  PERMISSION_LIST,
} from '@/services/youpei/permissions';
import { clearSession, saveSession } from '@/services/youpei/session';

const AccountPage: React.FC = () => {
  const { initialState, setInitialState } = useModel('@@initialState');
  const access = useAccess();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const user = initialState?.currentUser;
  const mode = initialState?.mode;
  const isSuper = user?.role === 'super_admin';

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

  const handleUpdateSelf = async (values: {
    username: string;
    password?: string;
    confirmPassword?: string;
    reservedPhone?: string;
  }) => {
    if (!user) return;
    if (values.password && values.password !== values.confirmPassword) {
      message.error('两次输入的新密码不一致');
      return;
    }

    const nextUsername = values.username.trim();
    const nextPassword = values.password?.trim() || undefined;
    const nextPhone = values.reservedPhone?.trim() || undefined;

    if (nextUsername === user.username && !nextPassword && !nextPhone) {
      message.info('未检测到任何资料变更');
      return;
    }

    setSaving(true);
    try {
      if (mode === 'demo') {
        const updatedUser = {
          ...user,
          username: nextUsername,
          ...(nextPhone
            ? {
                reserved_phone_masked:
                  nextPhone.length >= 7
                    ? `${nextPhone.slice(0, 3)}****${nextPhone.slice(-4)}`
                    : nextPhone,
              }
            : {}),
        };
        saveSession({
          mode: 'demo',
          apiBase: '',
          token: initialState?.token || 'demo-session-token',
          admin: updatedUser,
        });
        setInitialState((prev) => ({
          ...prev,
          currentUser: updatedUser,
        }));
        form.setFieldsValue({
          username: nextUsername,
          password: '',
          confirmPassword: '',
          reservedPhone: '',
        });
        message.success('演示模式资料已更新');
        return;
      }

      await changeOperator({
        op: 'update',
        id: user._id,
        username: nextUsername,
        password: nextPassword,
        reservedPhone: nextPhone,
      });
      message.success('账号资料已更新，旧会话已失效，请使用新凭据重新登录');
      handleLogout();
    } catch (err: any) {
      message.error(err?.message || '修改账号资料失败');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <PageContainer
      title="个人中心 / 账户管理"
      extra={[
        <Popconfirm
          key="logout"
          title="确定退出当前登录账号？"
          onConfirm={handleLogout}
        >
          <Button danger icon={<LogoutOutlined />}>
            退出登录
          </Button>
        </Popconfirm>,
      ]}
    >
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card>
            <Space
              direction="vertical"
              align="center"
              size={8}
              style={{ width: '100%', marginBottom: 20 }}
            >
              <Avatar
                size={72}
                icon={<UserOutlined />}
                style={{ backgroundColor: '#2563eb' }}
              />
              <Typography.Title level={4} style={{ margin: 0 }}>
                {user.username}
              </Typography.Title>
              <Space>
                <Tag color={isSuper ? 'gold' : 'blue'}>
                  {isSuper ? '超级管理员' : '运营管理员'}
                </Tag>
                <Tag color={mode === 'demo' ? 'geekblue' : 'green'}>
                  {mode === 'demo' ? '本地演示模式' : '正式云开发网关'}
                </Tag>
              </Space>
            </Space>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="账号编号">
                <Typography.Text code>{user._id}</Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="账号状态">
                <Tag color={user.status === 'disabled' ? 'red' : 'green'}>
                  {user.status === 'disabled' ? '停用' : '启用'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="预留手机号">
                {user.reserved_phone_masked || '未填写'}
              </Descriptions.Item>
              <Descriptions.Item label="小程序微信绑定">
                <Tag color={user.wechat_bound ? 'blue' : 'default'}>
                  {user.wechat_bound ? '已绑定微信' : '未绑定'}
                </Tag>
              </Descriptions.Item>
              {mode === 'api' && (
                <Descriptions.Item label="当前网关地址">
                  <Typography.Text copyable style={{ wordBreak: 'break-all' }}>
                    {initialState?.apiBase || '—'}
                  </Typography.Text>
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>

          <Card
            title={
              <Space>
                <SafetyCertificateOutlined />
                <span>我的业务权限</span>
              </Space>
            }
            style={{ marginTop: 16 }}
          >
            {isSuper ? (
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                <Typography.Text type="secondary">
                  超级管理员默认拥有全部业务权限及系统账号管理权限：
                </Typography.Text>
                <Space wrap size={[6, 8]}>
                  {PERMISSION_LIST.map((item) => (
                    <Tag key={item.code} color="blue">
                      {item.label}
                    </Tag>
                  ))}
                  <Tag color="gold">运营管理员与系统设置</Tag>
                </Space>
              </Space>
            ) : (
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                <Space wrap size={[6, 8]}>
                  {user.permissions?.length ? (
                    user.permissions.map((code) => (
                      <Tag key={code} color="geekblue">
                        {PERMISSION_LABELS[code] || code}
                      </Tag>
                    ))
                  ) : (
                    <Typography.Text type="secondary">
                      暂无单项业务授权（可查看经营汇总与已授权待办）
                    </Typography.Text>
                  )}
                </Space>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  组合能力：代建工单（
                  {access.canCreateOrder ? '可用' : '需工单+客户+目录权限'}）｜
                  手动派单/改派（
                  {access.canAssignOrder ? '可用' : '需工单+师傅权限'}）
                </Typography.Text>
              </Space>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card title="账号资料与安全设置">
            {isSuper ? (
              <>
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: 20 }}
                  message="修改账号名或登录密码后，当前登录令牌将立即失效，系统会自动退出并引导重新登录。"
                />
                <Form
                  form={form}
                  layout="vertical"
                  initialValues={{
                    username: user.username,
                    password: '',
                    confirmPassword: '',
                    reservedPhone: '',
                  }}
                  onFinish={handleUpdateSelf}
                >
                  <Form.Item
                    name="username"
                    label="登录账号名"
                    rules={[{ required: true, message: '请输入账号名' }]}
                  >
                    <Input autoComplete="off" />
                  </Form.Item>

                  <Form.Item
                    name="reservedPhone"
                    label="预留手机号"
                    extra={
                      user.wechat_bound
                        ? `当前账号已绑定微信（${user.reserved_phone_masked || '已留号'}），不能更改预留手机号。`
                        : '留空不修改；用于小程序端管理员微信绑定核验。'
                    }
                  >
                    <Input
                      disabled={Boolean(user.wechat_bound)}
                      placeholder="留空不修改，或输入 11 位手机号"
                    />
                  </Form.Item>

                  <Form.Item
                    name="password"
                    label="新密码（留空不修改）"
                    rules={[
                      {
                        min: 6,
                        message: '密码长度建议不少于 6 位',
                      },
                    ]}
                  >
                    <Input.Password
                      autoComplete="new-password"
                      placeholder="留空则保持当前密码不变"
                    />
                  </Form.Item>

                  <Form.Item
                    name="confirmPassword"
                    label="确认新密码"
                    dependencies={['password']}
                    rules={[
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          const pwd = getFieldValue('password');
                          if (!pwd || pwd === value) {
                            return Promise.resolve();
                          }
                          return Promise.reject(
                            new Error('两次输入的新密码不一致'),
                          );
                        },
                      }),
                    ]}
                  >
                    <Input.Password
                      autoComplete="new-password"
                      placeholder="再次输入新密码"
                    />
                  </Form.Item>

                  <Form.Item>
                    <Button type="primary" htmlType="submit" loading={saving}>
                      保存修改
                    </Button>
                  </Form.Item>
                </Form>
              </>
            ) : (
              <Alert
                type="info"
                showIcon
                message="普通运营管理员资料由超级管理员统一维护"
                description="根据后端权限策略（fn-org-auth 的 admin.crud 仅限超管调用），如需修改登录密码、预留手机号或调整六项业务授权，请联系超级管理员在「系统设置 → 运营管理员」中操作。改权或改密后重新登录即可生效。"
              />
            )}
          </Card>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default AccountPage;
