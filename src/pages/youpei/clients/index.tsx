import {
  CopyOutlined,
  PlusOutlined,
  ReloadOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { history, useAccess } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Drawer,
  Form,
  Input,
  Modal,
  message,
  Popconfirm,
  Radio,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchManagerInvites,
  fetchOrgDetail,
  fetchOrgMembers,
  fetchWorkspaceData,
  generateMemberCode,
  issueManagerInvite,
  saveClient,
  setOrgMemberRole,
  updateOrgSettings,
} from '@/services/youpei/api';
import { formatBeijingDateTime } from '@/services/youpei/overview';
import type {
  ClientOrg,
  InviteRecord,
  IssuedInvite,
  OrgDetail,
  OrgMember,
  WorkOrderRow,
} from '@/services/youpei/types';

const ORG_TYPE_LABELS: Record<string, string> = {
  enterprise: '企业',
  school: '学校',
};

const BILLING_CYCLE_LABELS: Record<string, string> = {
  monthly: '月结',
  quarterly: '季结',
};

const ClientsPage: React.FC = () => {
  const access = useAccess();
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<ClientOrg[]>([]);
  const [orders, setOrders] = useState<WorkOrderRow[]>([]);
  const [keyword, setKeyword] = useState('');

  // Create / Edit Org Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<ClientOrg | null>(null);
  const [savingOrg, setSavingOrg] = useState(false);
  const [orgForm] = Form.useForm();

  // Members & Invites Drawer
  const [activeOrg, setActiveOrg] = useState<ClientOrg | null>(null);
  const [drawerTab, setDrawerTab] = useState('members');
  const [membersLoading, setMembersLoading] = useState(false);
  const [members, setMembers] = useState<OrgMember[]>([]);

  const [invitesLoading, setInvitesLoading] = useState(false);
  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [issuedInvite, setIssuedInvite] = useState<IssuedInvite | null>(null);

  const [accessLoading, setAccessLoading] = useState(false);
  const [orgDetail, setOrgDetail] = useState<OrgDetail | null>(null);
  const [allowSelf, setAllowSelf] = useState(false);
  const [newCode, setNewCode] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchWorkspaceData({
        canOrders: access.canOrders,
        canClients: true,
        canWorkers: false,
      });
      setClients(data.clients);
      setOrders(data.orders);
    } catch (err: any) {
      message.error(err?.message || '客户单位加载失败');
    } finally {
      setLoading(false);
    }
  }, [access.canOrders]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredClients = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return clients;
    return clients.filter((c) =>
      [c.id, c.name, ORG_TYPE_LABELS[c.type] || c.type]
        .join(' ')
        .toLowerCase()
        .includes(kw),
    );
  }, [clients, keyword]);

  const openOrgModal = (org?: ClientOrg) => {
    setEditingOrg(org ?? null);
    if (org) {
      orgForm.setFieldsValue({
        name: org.name,
        orgType: org.type,
        allowSelfSelect: org.self,
        requireApproval: org.approval,
        billingCycle: org.cycle,
      });
    } else {
      orgForm.setFieldsValue({
        name: '',
        orgType: 'enterprise',
        allowSelfSelect: false,
        requireApproval: true,
        billingCycle: 'monthly',
        status: 'active',
        inviteCode: generateMemberCode(),
      });
    }
    setModalOpen(true);
  };

  const handleSaveOrg = async () => {
    const values = await orgForm.validateFields();
    setSavingOrg(true);
    try {
      if (editingOrg) {
        const diff: Record<string, any> = {};
        if (values.name !== editingOrg.name) diff.name = values.name;
        if (values.orgType !== editingOrg.type) diff.orgType = values.orgType;
        if (values.allowSelfSelect !== editingOrg.self) {
          diff.allowSelfSelect = values.allowSelfSelect;
        }
        if (values.requireApproval !== editingOrg.approval) {
          diff.requireApproval = values.requireApproval;
        }
        if (values.billingCycle !== editingOrg.cycle) {
          diff.billingCycle = values.billingCycle;
        }
        if (!Object.keys(diff).length) {
          message.info('未检测到资料变更');
          setModalOpen(false);
          return;
        }
        await saveClient({ op: 'update', id: editingOrg.id, ...diff });
        message.success('企业档案已更新');
      } else {
        await saveClient({ op: 'create', ...values });
        message.success('已新增客户单位');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '保存企业档案失败');
    } finally {
      setSavingOrg(false);
    }
  };

  const handleToggleStatus = async (org: ClientOrg) => {
    try {
      await saveClient(
        org.active
          ? { op: 'delete', id: org.id }
          : { op: 'update', id: org.id, status: 'active' },
      );
      message.success(org.active ? '已停用该单位' : '已重新启用该单位');
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '状态更新失败');
    }
  };

  const loadMembers = useCallback(async (orgId: string) => {
    setMembersLoading(true);
    try {
      const list = await fetchOrgMembers(orgId);
      setMembers(list);
    } catch (err: any) {
      message.error(err?.message || '成员列表加载失败');
    } finally {
      setMembersLoading(false);
    }
  }, []);

  const loadInvites = useCallback(async (orgId: string) => {
    setInvitesLoading(true);
    try {
      const list = await fetchManagerInvites(orgId);
      setInvites(list);
    } catch (err: any) {
      message.error(err?.message || '邀请记录加载失败');
    } finally {
      setInvitesLoading(false);
    }
  }, []);

  const loadOrgAccess = useCallback(async (orgId: string) => {
    setAccessLoading(true);
    try {
      const detail = await fetchOrgDetail(orgId);
      setOrgDetail(detail);
      setAllowSelf(detail.allow_self_select);
      setNewCode('');
    } catch (err: any) {
      message.error(err?.message || '读取加入设置失败');
    } finally {
      setAccessLoading(false);
    }
  }, []);

  const openManageDrawer = (org: ClientOrg) => {
    setActiveOrg(org);
    setDrawerTab('members');
    setIssuedInvite(null);
    loadMembers(org.id);
    loadInvites(org.id);
    loadOrgAccess(org.id);
  };

  const handleRoleChange = async (member: OrgMember) => {
    if (!activeOrg) return;
    const nextRole = member.org_role === 'org_admin' ? 'member' : 'org_admin';
    try {
      await setOrgMemberRole(activeOrg.id, member._id, nextRole);
      message.success(
        nextRole === 'org_admin' ? '已设为甲方管理员' : '已恢复为普通成员',
      );
      await loadMembers(activeOrg.id);
    } catch (err: any) {
      message.error(err?.message || '角色调整失败');
    }
  };

  const handleIssueManagerInvite = async (renewId?: string) => {
    if (!activeOrg) return;
    setInvitesLoading(true);
    try {
      const res = await issueManagerInvite(activeOrg.id, renewId);
      setIssuedInvite(res);
      message.success('已签发甲方管理员邀请码，请及时复制保存');
      await loadInvites(activeOrg.id);
    } catch (err: any) {
      message.error(err?.message || '签发邀请码失败');
    } finally {
      setInvitesLoading(false);
    }
  };

  const handleSaveOrgAccess = async () => {
    if (!activeOrg || !orgDetail) return;
    const payload: Record<string, any> = {};
    if (allowSelf !== orgDetail.allow_self_select) {
      payload.allowSelfSelect = allowSelf;
    }
    const trimmed = newCode.trim();
    if (trimmed && trimmed !== orgDetail.invite_code) {
      payload.inviteCode = trimmed;
    }
    if (!Object.keys(payload).length) {
      message.info('加入设置未发生变更');
      return;
    }
    setAccessLoading(true);
    try {
      const updated = await updateOrgSettings(activeOrg.id, payload);
      setOrgDetail(updated);
      setAllowSelf(updated.allow_self_select);
      setNewCode('');
      message.success('已保存成员加入设置');
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '保存失败');
    } finally {
      setAccessLoading(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(`已复制${label}`);
    } catch {
      message.warning('剪贴板写入失败，请手动选中复制');
    }
  };

  return (
    <PageContainer
      title="客户单位管理"
      extra={[
        <Button
          key="add"
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => openOrgModal()}
        >
          新增企业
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
        <div style={{ marginBottom: 16 }}>
          <Input.Search
            allowClear
            style={{ width: 320 }}
            placeholder="搜索单位编号、名称或类型"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        <Table
          rowKey="id"
          loading={loading}
          dataSource={filteredClients}
          pagination={{ pageSize: 12, showTotal: (t) => `共 ${t} 家单位` }}
          columns={[
            {
              title: '单位名称与编号',
              render: (_, row) => (
                <div>
                  <div style={{ fontWeight: 500 }}>{row.name}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    编号：{row.id}
                  </Typography.Text>
                </div>
              ),
            },
            {
              title: '类型 / 状态',
              width: 140,
              render: (_, row) => (
                <Space>
                  <span>{ORG_TYPE_LABELS[row.type] || row.type}</span>
                  <Tag color={row.active ? 'green' : 'default'}>
                    {row.active ? '启用' : '停用'}
                  </Tag>
                </Space>
              ),
            },
            {
              title: '加入方式',
              dataIndex: 'self',
              width: 120,
              render: (v: boolean) => (v ? '自由加入' : '邀请码加入'),
            },
            {
              title: '预约与增项审批',
              dataIndex: 'approval',
              width: 130,
              render: (v: boolean) => (
                <Tag color={v ? 'blue' : 'default'}>{v ? '开启' : '关闭'}</Tag>
              ),
            },
            {
              title: '结算周期',
              dataIndex: 'cycle',
              width: 100,
              render: (v: string) => BILLING_CYCLE_LABELS[v] || v,
            },
            ...(access.canOrders
              ? [
                  {
                    title: '工单数',
                    width: 90,
                    align: 'right' as const,
                    render: (_: any, row: ClientOrg) =>
                      orders.filter((o) => o.client === row.id).length,
                  },
                ]
              : []),
            {
              title: '操作',
              width: 280,
              render: (_, row) => (
                <Space size={4}>
                  <Button
                    type="link"
                    size="small"
                    onClick={() => openOrgModal(row)}
                  >
                    编辑
                  </Button>
                  <Button
                    type="link"
                    size="small"
                    icon={<TeamOutlined />}
                    onClick={() => openManageDrawer(row)}
                  >
                    成员与邀请码
                  </Button>
                  {access.canOrders && (
                    <Button
                      type="link"
                      size="small"
                      onClick={() =>
                        history.push(
                          `/orders?client=${encodeURIComponent(row.id)}`,
                        )
                      }
                    >
                      工单
                    </Button>
                  )}
                  <Popconfirm
                    title={
                      row.active
                        ? `确定停用「${row.name}」？`
                        : `确定重新启用「${row.name}」？`
                    }
                    description={
                      row.active
                        ? '停用后无法加入该单位或代建工单，历史档案保留。'
                        : '启用后将沿用当前加入方式、审批和结算设置。'
                    }
                    onConfirm={() => handleToggleStatus(row)}
                  >
                    <Button type="link" size="small" danger={row.active}>
                      {row.active ? '停用' : '启用'}
                    </Button>
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {/* Create / Edit Org Modal */}
      <Modal
        title={editingOrg ? `编辑企业档案（${editingOrg.id}）` : '新增客户单位'}
        open={modalOpen}
        confirmLoading={savingOrg}
        onOk={handleSaveOrg}
        onCancel={() => !savingOrg && setModalOpen(false)}
      >
        <Form form={orgForm} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="name"
            label="单位名称"
            rules={[{ required: true, message: '请输入单位名称' }]}
          >
            <Input placeholder="例如：广东外语外贸大学" />
          </Form.Item>

          <Space style={{ display: 'flex' }} size={16}>
            <Form.Item
              name="orgType"
              label="单位类型"
              style={{ flex: 1 }}
              rules={[{ required: true }]}
            >
              <Select
                options={[
                  { label: '企业', value: 'enterprise' },
                  { label: '学校', value: 'school' },
                ]}
              />
            </Form.Item>
            <Form.Item
              name="billingCycle"
              label="结算周期"
              style={{ flex: 1 }}
              rules={[{ required: true }]}
            >
              <Select
                options={[
                  { label: '月结', value: 'monthly' },
                  { label: '季结', value: 'quarterly' },
                ]}
              />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={16}>
            <Form.Item
              name="allowSelfSelect"
              label="成员加入方式"
              style={{ flex: 1 }}
            >
              <Select
                options={[
                  { label: '邀请码加入', value: false },
                  { label: '自由加入', value: true },
                ]}
              />
            </Form.Item>
            <Form.Item
              name="requireApproval"
              label="预约与增项审批"
              style={{ flex: 1 }}
            >
              <Select
                options={[
                  { label: '开启审批', value: true },
                  { label: '免审批', value: false },
                ]}
              />
            </Form.Item>
          </Space>

          {!editingOrg && (
            <>
              <Form.Item
                name="inviteCode"
                label="企业成员码"
                rules={[{ required: true, message: '请输入或生成成员码' }]}
                extra="可供单位普通成员重复使用；即使自由加入也会保留此成员码。"
              >
                <Space.Compact style={{ width: '100%' }}>
                  <Input />
                  <Button
                    onClick={() =>
                      orgForm.setFieldValue('inviteCode', generateMemberCode())
                    }
                  >
                    随机生成
                  </Button>
                </Space.Compact>
              </Form.Item>

              <Form.Item name="status" label="初始状态">
                <Select
                  options={[
                    { label: '启用', value: 'active' },
                    { label: '停用', value: 'disabled' },
                  ]}
                />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>

      {/* Members & Invites Drawer */}
      <Drawer
        title={
          activeOrg ? `${activeOrg.name}（${activeOrg.id}）· 成员与邀请码` : ''
        }
        width={760}
        open={Boolean(activeOrg)}
        onClose={() => setActiveOrg(null)}
      >
        {activeOrg && (
          <Tabs
            activeKey={drawerTab}
            onChange={setDrawerTab}
            items={[
              {
                key: 'members',
                label: `企业成员（${members.length}）`,
                children: (
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Typography.Text type="secondary">
                        其中{' '}
                        {
                          members.filter((m) => m.org_role === 'org_admin')
                            .length
                        }{' '}
                        位甲方管理员
                      </Typography.Text>
                      <Button
                        size="small"
                        onClick={() => loadMembers(activeOrg.id)}
                        loading={membersLoading}
                      >
                        刷新成员
                      </Button>
                    </div>
                    <Table
                      rowKey="_id"
                      size="small"
                      loading={membersLoading}
                      dataSource={members}
                      pagination={{ pageSize: 10 }}
                      columns={[
                        {
                          title: '姓名 / 编号',
                          render: (_, m) => (
                            <div>
                              <div>{m.name || '未填写姓名'}</div>
                              <Typography.Text
                                type="secondary"
                                style={{ fontSize: 12 }}
                              >
                                {m._id}
                              </Typography.Text>
                            </div>
                          ),
                        },
                        {
                          title: '联系电话',
                          dataIndex: 'phone',
                          render: (v: string) => v || '—',
                        },
                        {
                          title: '单位角色',
                          dataIndex: 'org_role',
                          render: (role: string) => (
                            <Tag
                              color={role === 'org_admin' ? 'blue' : 'default'}
                            >
                              {role === 'org_admin' ? '甲方管理员' : '普通成员'}
                            </Tag>
                          ),
                        },
                        {
                          title: '操作',
                          render: (_, m) => (
                            <Popconfirm
                              title={
                                m.org_role === 'org_admin'
                                  ? '确定撤销其甲方管理员身份？'
                                  : '确定将其设为甲方管理员？'
                              }
                              onConfirm={() => handleRoleChange(m)}
                            >
                              <Button type="link" size="small">
                                {m.org_role === 'org_admin'
                                  ? '撤销管理员'
                                  : '设为管理员'}
                              </Button>
                            </Popconfirm>
                          ),
                        },
                      ]}
                    />
                  </Space>
                ),
              },
              {
                key: 'manager-invites',
                label: '甲方管理员邀请码',
                children: (
                  <Space
                    direction="vertical"
                    size={16}
                    style={{ width: '100%' }}
                  >
                    <Space>
                      <Button
                        type="primary"
                        disabled={!activeOrg.active || invitesLoading}
                        onClick={() => handleIssueManagerInvite()}
                      >
                        签发管理员码
                      </Button>
                      <Button
                        onClick={() => loadInvites(activeOrg.id)}
                        loading={invitesLoading}
                      >
                        刷新记录
                      </Button>
                      <Typography.Text type="secondary">
                        一人一码，24 小时内有效，使用一次即失效。
                      </Typography.Text>
                    </Space>

                    {issuedInvite && (
                      <Alert
                        type="success"
                        showIcon
                        message="新签发的甲方管理员邀请码（仅本次展示，请立即复制）"
                        description={
                          <Space
                            direction="vertical"
                            size={6}
                            style={{ marginTop: 6 }}
                          >
                            <Space>
                              <Typography.Text
                                code
                                strong
                                style={{ fontSize: 18 }}
                              >
                                {issuedInvite.inviteCode}
                              </Typography.Text>
                              <Button
                                size="small"
                                icon={<CopyOutlined />}
                                onClick={() =>
                                  copyText(issuedInvite.inviteCode, '邀请码')
                                }
                              >
                                复制
                              </Button>
                              <Button
                                size="small"
                                onClick={() => setIssuedInvite(null)}
                              >
                                隐藏
                              </Button>
                            </Space>
                            <Typography.Text type="secondary">
                              到期时间（北京）：
                              {formatBeijingDateTime(issuedInvite.expires_at)}
                            </Typography.Text>
                          </Space>
                        }
                      />
                    )}

                    <Table
                      rowKey="_id"
                      size="small"
                      loading={invitesLoading}
                      dataSource={invites}
                      pagination={{ pageSize: 8 }}
                      columns={[
                        {
                          title: '签发时间',
                          dataIndex: 'issued_at',
                          render: (v: number) => formatBeijingDateTime(v),
                        },
                        {
                          title: '到期时间',
                          dataIndex: 'expires_at',
                          render: (v: number) => formatBeijingDateTime(v),
                        },
                        {
                          title: '使用时间',
                          dataIndex: 'used_at',
                          render: (v?: number) => formatBeijingDateTime(v),
                        },
                        {
                          title: '状态',
                          render: (_, r) => {
                            if (r.used_at)
                              return <Tag color="green">已使用</Tag>;
                            if (r.expires_at <= Date.now()) {
                              return <Tag color="default">已过期</Tag>;
                            }
                            return <Tag color="blue">待使用</Tag>;
                          },
                        },
                        {
                          title: '操作',
                          render: (_, r) => {
                            if (r.used_at) return '—';
                            if (r.expires_at <= Date.now()) {
                              return (
                                <Button
                                  type="link"
                                  size="small"
                                  disabled={!activeOrg.active}
                                  onClick={() =>
                                    handleIssueManagerInvite(r._id)
                                  }
                                >
                                  换新
                                </Button>
                              );
                            }
                            return (
                              <Typography.Text type="secondary">
                                有效期内
                              </Typography.Text>
                            );
                          },
                        },
                      ]}
                    />
                  </Space>
                ),
              },
              {
                key: 'member-access',
                label: '企业成员码与加入方式',
                children: orgDetail ? (
                  <Space
                    direction="vertical"
                    size={16}
                    style={{ width: '100%' }}
                  >
                    <div>
                      <Typography.Text strong style={{ marginRight: 16 }}>
                        加入方式
                      </Typography.Text>
                      <Radio.Group
                        value={allowSelf}
                        onChange={(e) => setAllowSelf(e.target.value)}
                      >
                        <Radio value={false}>邀请码加入</Radio>
                        <Radio value={true}>自由加入</Radio>
                      </Radio.Group>
                    </div>

                    <Card size="small" style={{ background: '#f8fafc' }}>
                      <Space>
                        <Typography.Text>当前企业成员码：</Typography.Text>
                        <Typography.Text code strong style={{ fontSize: 16 }}>
                          {orgDetail.invite_code}
                        </Typography.Text>
                        <Button
                          size="small"
                          icon={<CopyOutlined />}
                          onClick={() =>
                            copyText(orgDetail.invite_code, '成员码')
                          }
                        >
                          复制
                        </Button>
                      </Space>
                    </Card>

                    <div>
                      <Typography.Text
                        strong
                        style={{ display: 'block', marginBottom: 8 }}
                      >
                        更换新成员码（留空保持不变）
                      </Typography.Text>
                      <Space.Compact style={{ width: 380 }}>
                        <Input
                          value={newCode}
                          onChange={(e) => setNewCode(e.target.value)}
                          placeholder="留空则保留当前成员码"
                        />
                        <Button
                          onClick={() => setNewCode(generateMemberCode())}
                        >
                          随机生成
                        </Button>
                      </Space.Compact>
                      <Typography.Paragraph
                        type="secondary"
                        style={{ marginTop: 8, marginBottom: 0, fontSize: 12 }}
                      >
                        换码保存后旧成员码立即失效，不影响已加入成员，也不改变预约审批设置。
                      </Typography.Paragraph>
                    </div>

                    <Button
                      type="primary"
                      loading={accessLoading}
                      onClick={handleSaveOrgAccess}
                    >
                      保存加入设置
                    </Button>
                  </Space>
                ) : (
                  <Typography.Text type="secondary">加载中...</Typography.Text>
                ),
              },
            ]}
          />
        )}
      </Drawer>
    </PageContainer>
  );
};

export default ClientsPage;
