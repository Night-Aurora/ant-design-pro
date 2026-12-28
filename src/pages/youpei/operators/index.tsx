import {
  CopyOutlined,
  KeyOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Modal,
  message,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import {
  changeOperator,
  fetchOperators,
  issueOperatorInvite,
} from '@/services/youpei/api';
import { formatBeijingDateTime } from '@/services/youpei/overview';
import {
  diffOperatorChanges,
  PERMISSION_LABELS,
  PERMISSION_LIST,
} from '@/services/youpei/permissions';
import type {
  IssuedInvite,
  OperatorAccount,
  PermissionCode,
} from '@/services/youpei/types';

function getInviteStatus(inv?: OperatorAccount['invitation']) {
  if (!inv) return '未签发';
  if (inv.used_at) return '已使用';
  return inv.expires_at <= Date.now() ? '已失效' : '待使用';
}

const OperatorsPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<OperatorAccount[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OperatorAccount | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  // Remember plaintext invite codes issued during this login session only
  const [rememberedCodes, setRememberedCodes] = useState<
    Record<string, IssuedInvite & { issued_at: number }>
  >({});
  const [codeModal, setCodeModal] = useState<{
    username: string;
    phone?: string;
    invite: IssuedInvite;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchOperators();
      setAccounts(list);
    } catch (err: any) {
      message.error(err?.message || '运营管理员列表加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openModal = (row?: OperatorAccount) => {
    setEditing(row ?? null);
    form.resetFields();
    form.setFieldsValue({
      username: row?.username ?? '',
      password: '',
      status: row?.status ?? 'active',
      reservedPhone: '',
      grants: row?.permissions ?? [],
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const payload = diffOperatorChanges(
        {
          op: editing ? 'update' : 'create',
          id: editing?._id,
          username: values.username.trim(),
          password: values.password || undefined,
          status: values.status,
          reservedPhone: values.reservedPhone?.trim() || undefined,
          grants: values.grants ?? [],
        },
        editing?.permissions ?? [],
      );
      await changeOperator(payload);
      message.success(
        editing
          ? '运营账号已更新（如修改了权限或密码，对方需重新登录）'
          : '已新建运营管理员账号',
      );
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '保存运营账号失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: OperatorAccount) => {
    try {
      await changeOperator({ op: 'delete', id: row._id });
      message.success(`已删除运营管理员「${row.username}」`);
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  const handleIssueInvite = async (row: OperatorAccount) => {
    setLoading(true);
    try {
      const result = await issueOperatorInvite(row);
      const issuedAt = result.issued_at || result.expires_at - 86400000;
      setRememberedCodes((prev) => ({
        ...prev,
        [row._id]: { ...result, issued_at: issuedAt },
      }));
      setCodeModal({
        username: row.username,
        phone: row.reserved_phone_masked,
        invite: result,
      });
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '签发微信绑定邀请码失败');
    } finally {
      setLoading(false);
    }
  };

  const getRemembered = (row: OperatorAccount): string | undefined => {
    const saved = rememberedCodes[row._id];
    if (
      saved &&
      row.invitation &&
      saved._id === row.invitation._id &&
      saved.issued_at === row.invitation.issued_at
    ) {
      return saved.inviteCode;
    }
    return undefined;
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      message.success('已复制邀请码');
    } catch {
      message.warning('剪贴板写入失败，请手动复制');
    }
  };

  return (
    <PageContainer
      title="运营管理员与权限"
      subTitle="仅超级管理员可访问；普通管理员可自由组合六项业务授权，改权或改密后须重新登录"
      extra={[
        <Button
          key="add"
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => openModal()}
        >
          新建运营管理员
        </Button>,
        <Button
          key="refresh"
          icon={<ReloadOutlined />}
          onClick={loadData}
          loading={loading}
        >
          刷新
        </Button>,
      ]}
    >
      <Card>
        <Table
          rowKey="_id"
          loading={loading}
          dataSource={accounts}
          pagination={{ pageSize: 10 }}
          columns={[
            {
              title: '账号与状态',
              width: 170,
              render: (_, row) => (
                <Space direction="vertical" size={2}>
                  <Typography.Text strong>{row.username}</Typography.Text>
                  <Tag color={row.status === 'active' ? 'green' : 'default'}>
                    {row.status === 'active' ? '启用' : '停用'}
                  </Tag>
                </Space>
              ),
            },
            {
              title: '预留手机号 / 微信绑定',
              width: 190,
              render: (_, row) => (
                <Space direction="vertical" size={2}>
                  <span>{row.reserved_phone_masked || '未填手机号'}</span>
                  <Tag color={row.wechat_bound ? 'blue' : 'default'}>
                    {row.wechat_bound ? '已绑定微信' : '未绑定微信'}
                  </Tag>
                </Space>
              ),
            },
            {
              title: '已授业务权限',
              render: (_, row) =>
                row.permissions.length ? (
                  <Space wrap size={[4, 4]}>
                    {row.permissions.map((code: PermissionCode) => (
                      <Tag key={code} color="geekblue">
                        {PERMISSION_LABELS[code] || code}
                      </Tag>
                    ))}
                  </Space>
                ) : (
                  <Typography.Text type="secondary">
                    无业务授权（仅可看经营汇总）
                  </Typography.Text>
                ),
            },
            {
              title: '微信绑定邀请码（北京）',
              width: 240,
              render: (_, row) => {
                const status = getInviteStatus(row.invitation);
                const plain = getRemembered(row);
                return (
                  <Space direction="vertical" size={2}>
                    <span>{status}</span>
                    {row.invitation && (
                      <>
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 12 }}
                        >
                          到期：
                          {formatBeijingDateTime(row.invitation.expires_at)}
                        </Typography.Text>
                        {plain && (
                          <Space size={4}>
                            <Typography.Text code>{plain}</Typography.Text>
                            <Button
                              type="link"
                              size="small"
                              onClick={() =>
                                setCodeModal({
                                  username: row.username,
                                  phone: row.reserved_phone_masked,
                                  invite: {
                                    ...row.invitation!,
                                    inviteCode: plain,
                                  },
                                })
                              }
                            >
                              查看复制
                            </Button>
                          </Space>
                        )}
                      </>
                    )}
                  </Space>
                );
              },
            },
            {
              title: '操作',
              width: 230,
              render: (_, row) => {
                const status = getInviteStatus(row.invitation);
                const canIssue =
                  row.status === 'active' &&
                  !row.wechat_bound &&
                  Boolean(row.reserved_phone_masked) &&
                  (!row.invitation || status === '已失效');
                return (
                  <Space wrap size={4}>
                    <Button
                      type="link"
                      size="small"
                      onClick={() => openModal(row)}
                    >
                      编辑权限
                    </Button>
                    {canIssue && (
                      <Button
                        type="link"
                        size="small"
                        icon={<KeyOutlined />}
                        onClick={() => handleIssueInvite(row)}
                      >
                        {row.invitation ? '重签绑定码' : '签发绑定码'}
                      </Button>
                    )}
                    <Popconfirm
                      title={`确定删除运营管理员「${row.username}」？`}
                      description="此操作会解除其微信关联且无法撤销。"
                      onConfirm={() => handleDelete(row)}
                    >
                      <Button type="link" size="small" danger>
                        删除
                      </Button>
                    </Popconfirm>
                  </Space>
                );
              },
            },
          ]}
        />
      </Card>

      {/* Create / Edit Operator Modal */}
      <Modal
        title={editing ? `编辑运营账号：${editing.username}` : '新建运营管理员'}
        open={modalOpen}
        width={620}
        confirmLoading={saving}
        onOk={handleSave}
        onCancel={() => !saving && setModalOpen(false)}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Space style={{ display: 'flex' }} size={16}>
            <Form.Item
              name="username"
              label="登录账号"
              style={{ flex: 1 }}
              rules={[{ required: true, message: '请输入账号' }]}
            >
              <Input autoComplete="off" />
            </Form.Item>
            <Form.Item
              name="password"
              label={editing ? '新密码（留空不改）' : '初始密码'}
              style={{ flex: 1 }}
              rules={
                editing ? [] : [{ required: true, message: '请输入初始密码' }]
              }
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={16}>
            <Form.Item name="status" label="账号状态" style={{ width: 160 }}>
              <Select
                options={[
                  { label: '启用', value: 'active' },
                  { label: '停用', value: 'disabled' },
                ]}
              />
            </Form.Item>
            <Form.Item
              name="reservedPhone"
              label="预留手机号（用于小程序微信绑定核验）"
              style={{ flex: 1 }}
              rules={
                editing
                  ? []
                  : [{ required: true, message: '新建账号须填预留手机号' }]
              }
              extra={
                editing?.wechat_bound
                  ? `已绑定微信（${editing.reserved_phone_masked}），不可更改预留手机号。`
                  : editing?.reserved_phone_masked
                    ? `当前：${editing.reserved_phone_masked}，留空不修改；改号将使原未用邀请码失效。`
                    : '须与微信验证的手机号一致。'
              }
            >
              <Input
                disabled={Boolean(editing?.wechat_bound)}
                placeholder={editing ? '留空不修改' : '请输入 11 位手机号'}
              />
            </Form.Item>
          </Space>

          <Form.Item name="grants" label="业务授权（可多选或清空）">
            <Checkbox.Group style={{ width: '100%' }}>
              <Space wrap size={[16, 12]}>
                {PERMISSION_LIST.map((item) => (
                  <Checkbox key={item.code} value={item.code}>
                    {item.label}
                  </Checkbox>
                ))}
              </Space>
            </Checkbox.Group>
          </Form.Item>

          <Alert
            type="info"
            showIcon
            message="权限组合说明"
            description="代建工单需同时具备「工单 + 客户单位 + 服务目录」权限；派单/改派需同时具备「工单 + 师傅审核」权限。修改账号后对方需重新登录。"
          />
        </Form>
      </Modal>

      {/* WeChat Binding Invite Code Modal */}
      <Modal
        title={
          codeModal
            ? `微信绑定邀请码 · ${codeModal.username}`
            : '微信绑定邀请码'
        }
        open={Boolean(codeModal)}
        onCancel={() => setCodeModal(null)}
        footer={[
          <Button
            key="copy"
            type="primary"
            icon={<CopyOutlined />}
            onClick={() => codeModal && copyCode(codeModal.invite.inviteCode)}
          >
            复制邀请码
          </Button>,
          <Button key="close" onClick={() => setCodeModal(null)}>
            关闭
          </Button>,
        ]}
      >
        {codeModal && (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Alert
              type="success"
              showIcon
              message={`微信验证手机号须与 ${codeModal.phone || '预留手机号'} 一致，24 小时内限用一次。`}
            />
            <Card
              size="small"
              style={{ textAlign: 'center', background: '#f8fafc' }}
            >
              <Typography.Text code strong style={{ fontSize: 22 }}>
                {codeModal.invite.inviteCode}
              </Typography.Text>
            </Card>
            <Typography.Text type="secondary">
              到期时间（北京时间）：
              {formatBeijingDateTime(codeModal.invite.expires_at)}
            </Typography.Text>
            <Typography.Text type="secondary">
              小程序核销入口：「我的 → 设置 → 身份设置 →
              使用管理员邀请码」。刷新或退出登录后将清除明码。
            </Typography.Text>
          </Space>
        )}
      </Modal>
    </PageContainer>
  );
};

export default OperatorsPage;
