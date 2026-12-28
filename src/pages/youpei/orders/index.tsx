import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { history, useAccess, useLocation } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Drawer,
  Form,
  Input,
  Modal,
  message,
  Radio,
  Select,
  Space,
  Spin,
  Steps,
  Table,
  Tag,
  Typography,
} from 'antd';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createWorkOrder,
  dispatchWorkOrder,
  eligibleWorkers,
  fetchActiveServices,
  fetchAvailableSlots,
  fetchOrderDetail,
  fetchWorkspaceData,
  generateRequestId,
  getEffectiveToday,
} from '@/services/youpei/api';
import { ApiError } from '@/services/youpei/client';
import {
  filterOrdersByDate,
  formatBeijingDateTime,
  ORDER_STATUS_COLORS,
} from '@/services/youpei/overview';
import type {
  ClientOrg,
  ServiceOption,
  WorkerItem,
  WorkOrderRow,
} from '@/services/youpei/types';

const OrdersPage: React.FC = () => {
  const access = useAccess();
  const location = useLocation();
  const today = getEffectiveToday();

  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<WorkOrderRow[]>([]);
  const [clients, setClients] = useState<ClientOrg[]>([]);
  const [workers, setWorkers] = useState<WorkerItem[]>([]);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [dateScope, setDateScope] = useState<string>('');
  const [clientFilter, setClientFilter] = useState<string>('');
  const [workerFilter, setWorkerFilter] = useState<string>('');
  const [stateFilter, setStateFilter] = useState<string>('全部');

  // Detail drawer
  const [detailOrder, setDetailOrder] = useState<WorkOrderRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create order modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [catalogOptions, setCatalogOptions] = useState<ServiceOption[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotError, setSlotError] = useState('');
  const [createForm] = Form.useForm();
  const idempotencyRef = useRef<{ fingerprint: string; requestId: string }>({
    fingerprint: '',
    requestId: '',
  });

  // Dispatch modal
  const [dispatchOrder, setDispatchOrder] = useState<WorkOrderRow | null>(null);
  const [dispatchWorkerId, setDispatchWorkerId] = useState<string>('');
  const [dispatchNote, setDispatchNote] = useState<string>('');
  const [dispatchBusy, setDispatchBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchWorkspaceData({
        canOrders: access.canOrders,
        canClients: access.canClients,
        canWorkers: access.canWorkers,
      });
      setOrders(data.orders);
      setClients(data.clients);
      setWorkers(data.workers);
    } catch (err: any) {
      message.error(err?.message || '工单数据加载失败');
    } finally {
      setLoading(false);
    }
  }, [access.canOrders, access.canClients, access.canWorkers]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openDetail = useCallback(async (rowOrId: WorkOrderRow | string) => {
    setDetailLoading(true);
    if (typeof rowOrId !== 'string') {
      setDetailOrder(rowOrId);
    }
    try {
      const id = typeof rowOrId === 'string' ? rowOrId : rowOrId.id;
      const fresh = await fetchOrderDetail(id);
      setDetailOrder(fresh);
    } catch (err: any) {
      message.error(err?.message || '读取工单详情失败');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // Sync URL query params (?date=...&state=...&client=...&orderId=...)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const qDate = params.get('date');
    const qState = params.get('state');
    const qClient = params.get('client');
    const qOrderId = params.get('orderId');

    if (qDate !== null) setDateScope(qDate);
    if (qState) setStateFilter(qState);
    if (qClient !== null) setClientFilter(qClient);
    if (qOrderId) {
      openDetail(qOrderId);
    }
  }, [location.search, openDetail]);

  const matchedBeforeState = useMemo(() => {
    const base = filterOrdersByDate(orders, dateScope || undefined, today);
    const kw = keyword.trim().toLowerCase();
    return base.filter((row) => {
      if (clientFilter && row.client !== clientFilter) return false;
      if (workerFilter && row.worker !== workerFilter) return false;
      if (!kw) return true;
      return [
        row.number,
        row.org,
        row.fault,
        row.service,
        row.address,
        row.person,
        row.phone,
        row.workerName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(kw);
    });
  }, [orders, dateScope, today, clientFilter, workerFilter, keyword]);

  const stateCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of matchedBeforeState) {
      map.set(row.state, (map.get(row.state) ?? 0) + 1);
    }
    return map;
  }, [matchedBeforeState]);

  const filteredOrders = useMemo(() => {
    if (stateFilter === '全部') return matchedBeforeState;
    return matchedBeforeState.filter((row) => row.state === stateFilter);
  }, [matchedBeforeState, stateFilter]);

  const dateChoices = useMemo(
    () =>
      Array.from({ length: 8 }, (_, idx) =>
        new Date(Date.parse(today) + idx * 86400000).toISOString().slice(0, 10),
      ),
    [today],
  );

  const loadSlots = useCallback(
    async (day: string) => {
      setSlotsLoading(true);
      setSlotError('');
      setSlots([]);
      createForm.setFieldValue('slotKey', undefined);
      try {
        const list = await fetchAvailableSlots(day);
        setSlots(list);
      } catch (err: any) {
        setSlotError(err?.message || '排班读取失败');
      } finally {
        setSlotsLoading(false);
      }
    },
    [createForm],
  );

  const openCreateModal = async () => {
    createForm.resetFields();
    setSelectedItemId('');
    setSelectedDate(today);
    createForm.setFieldsValue({ date: today });
    setCreateOpen(true);
    try {
      const svc = await fetchActiveServices();
      setCatalogOptions(svc);
    } catch (err: any) {
      message.error(err?.message || '加载在售服务目录失败');
    }
    loadSlots(today);
  };

  const handleCreateSubmit = async () => {
    const values = await createForm.validateFields();
    const payload = {
      orgId: values.orgId,
      variantId: values.variantId,
      date: values.date,
      slotKey: values.slotKey,
      address: {
        name: values.addressName.trim(),
        detail: values.addressDetail.trim(),
      },
      contact: {
        name: values.contactName.trim(),
        phone: values.contactPhone.trim(),
      },
      faultDesc: values.faultDesc.trim(),
    };

    const fingerprint = JSON.stringify(payload);
    if (idempotencyRef.current.fingerprint !== fingerprint) {
      idempotencyRef.current = {
        fingerprint,
        requestId: generateRequestId(),
      };
    }

    setCreateBusy(true);
    try {
      const created = await createWorkOrder(
        payload,
        idempotencyRef.current.requestId,
      );
      message.success(`建单成功：${created.number}（${created.state}）`);
      setCreateOpen(false);
      idempotencyRef.current = { fingerprint: '', requestId: '' };
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '新建工单失败');
      if (err instanceof ApiError && err.code === 'CONFLICT_SLOT_FULL') {
        loadSlots(values.date);
      }
    } finally {
      setCreateBusy(false);
    }
  };

  const openDispatchModal = (row: WorkOrderRow) => {
    setDispatchOrder(row);
    setDispatchWorkerId('');
    setDispatchNote('');
  };

  const handleDispatchSubmit = async () => {
    if (!dispatchOrder) return;
    if (!dispatchWorkerId) {
      message.warning('请先选择维修师傅');
      return;
    }
    const isReassign = Boolean(dispatchOrder.worker);
    if (isReassign && !dispatchNote.trim()) {
      message.warning('改派师傅时请填写改派原因');
      return;
    }

    setDispatchBusy(true);
    try {
      await dispatchWorkOrder(
        dispatchOrder,
        dispatchWorkerId,
        dispatchNote.trim() || undefined,
      );
      message.success(isReassign ? '已改派师傅' : '派单成功');
      setDispatchOrder(null);
      if (detailOrder?.id === dispatchOrder.id) {
        setDetailOrder(null);
      }
      await loadData();
    } catch (err: any) {
      message.error(err?.message || '派单失败');
      if (err instanceof ApiError && err.code === 'CONFLICT_ALREADY_ASSIGNED') {
        setDispatchOrder(null);
        await loadData();
      }
    } finally {
      setDispatchBusy(false);
    }
  };

  const workloadOf = (workerId: string) =>
    orders.filter(
      (o) =>
        o.worker === workerId &&
        ['待维修', '维修中', '已暂停'].includes(o.state),
    ).length;

  const activeClients = useMemo(
    () => clients.filter((c) => c.active),
    [clients],
  );

  const selectedOrgId = Form.useWatch('orgId', createForm);
  const selectedClient = useMemo(
    () => activeClients.find((c) => c.id === selectedOrgId),
    [activeClients, selectedOrgId],
  );

  const variantOptions = useMemo(
    () =>
      catalogOptions.find((item) => item.id === selectedItemId)?.variants ?? [],
    [catalogOptions, selectedItemId],
  );

  const candidateWorkers = useMemo(() => {
    if (!dispatchOrder) return [];
    return eligibleWorkers(dispatchOrder, workers).filter(
      (w) => w.id !== dispatchOrder.worker,
    );
  }, [dispatchOrder, workers]);

  const progressSteps = (order: WorkOrderRow) => {
    if (order.state === '已取消') {
      return {
        current: 2,
        items: [
          { title: '已提交报修' },
          { title: '已生成工单' },
          { title: '已取消' },
        ],
      };
    }
    const map: Record<string, number> = {
      待审批: 0,
      待派单: 1,
      待维修: 2,
      维修中: 3,
      已完成: 4,
    };
    const current = map[order.state] ?? 1;
    return {
      current,
      items: [
        { title: '已提交报修' },
        { title: '待派单' },
        { title: '待维修' },
        { title: '维修中' },
        { title: '已完成' },
      ],
    };
  };

  const stateTabs = [
    '全部',
    '待审批',
    '待派单',
    '待维修',
    '维修中',
    '已暂停',
    '已完成',
    '已取消',
  ];

  return (
    <PageContainer
      title="工单管理"
      extra={[
        access.canCreateOrder ? (
          <Button
            key="create"
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreateModal}
          >
            代建工单
          </Button>
        ) : null,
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
      <Card style={{ marginBottom: 16 }}>
        <Space wrap size={[12, 12]} style={{ width: '100%' }}>
          <Input.Search
            allowClear
            placeholder="搜索单号、单位、报修内容、地址、联系人"
            style={{ width: 300 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Select
            allowClear
            placeholder="日期范围"
            style={{ width: 160 }}
            value={dateScope || undefined}
            onChange={(val) => {
              setDateScope(val || '');
              if (location.search) history.replace('/orders');
            }}
            options={[
              { label: `今日并集（${today}）`, value: 'today' },
              ...dateChoices.map((d) => ({ label: `预约日 ${d}`, value: d })),
            ]}
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="按客户单位筛选"
            style={{ width: 200 }}
            value={clientFilter || undefined}
            onChange={(val) => setClientFilter(val || '')}
            options={clients.map((c) => ({ label: c.name, value: c.id }))}
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="按维修师傅筛选"
            style={{ width: 160 }}
            value={workerFilter || undefined}
            onChange={(val) => setWorkerFilter(val || '')}
            options={workers.map((w) => ({ label: w.name, value: w.id }))}
          />
        </Space>

        <Space wrap size={[8, 8]} style={{ marginTop: 14 }}>
          {stateTabs.map((st) => {
            const count =
              st === '全部'
                ? matchedBeforeState.length
                : (stateCounts.get(st) ?? 0);
            const active = stateFilter === st;
            return (
              <Tag.CheckableTag
                key={st}
                checked={active}
                onChange={() => setStateFilter(st)}
                style={{
                  border: active ? '1px solid #2563eb' : '1px solid #e2e8f0',
                  padding: '3px 10px',
                  borderRadius: 6,
                }}
              >
                {st} ({count})
              </Tag.CheckableTag>
            );
          })}
        </Space>
      </Card>

      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={filteredOrders}
          scroll={{ x: 1080 }}
          pagination={{ pageSize: 15, showTotal: (t) => `共 ${t} 条工单` }}
          columns={[
            {
              title: '工单号',
              dataIndex: 'number',
              width: 190,
              render: (text: string, row) => (
                <Button
                  type="link"
                  style={{ padding: 0 }}
                  onClick={() => openDetail(row)}
                >
                  {text}
                </Button>
              ),
            },
            {
              title: '状态',
              dataIndex: 'state',
              width: 96,
              render: (state: string) => (
                <Tag color={ORDER_STATUS_COLORS[state]}>{state}</Tag>
              ),
            },
            {
              title: '客户单位 / 地址',
              width: 220,
              render: (_, row) => (
                <div>
                  <div style={{ fontWeight: 500 }}>{row.org}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {row.address || '—'}
                  </Typography.Text>
                </div>
              ),
            },
            {
              title: '报修内容 / 服务',
              width: 200,
              render: (_, row) => (
                <div>
                  <div>{row.fault}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {row.service}
                  </Typography.Text>
                </div>
              ),
            },
            {
              title: '预约时间',
              width: 160,
              render: (_, row) => `${row.date} ${row.slot}`,
            },
            {
              title: '维修师傅',
              dataIndex: 'workerName',
              width: 110,
              render: (v: string) => v || '—',
            },
            {
              title: '操作',
              width: 150,
              fixed: 'right',
              render: (_, row) => {
                const canDispatch =
                  access.canAssignOrder &&
                  ['待派单', '待维修'].includes(row.state);
                return (
                  <Space size={4}>
                    <Button
                      type="link"
                      size="small"
                      onClick={() => openDetail(row)}
                    >
                      详情
                    </Button>
                    {canDispatch && (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => openDispatchModal(row)}
                      >
                        {row.state === '待维修' ? '改派' : '派单'}
                      </Button>
                    )}
                  </Space>
                );
              },
            },
          ]}
        />
      </Card>

      {/* Order Detail Drawer */}
      <Drawer
        title="工单详情"
        width={600}
        open={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        extra={
          detailOrder &&
          access.canAssignOrder &&
          ['待派单', '待维修'].includes(detailOrder.state) ? (
            <Button
              type="primary"
              onClick={() => openDispatchModal(detailOrder)}
            >
              {detailOrder.state === '待维修' ? '改派师傅' : '手动派单'}
            </Button>
          ) : null
        }
      >
        {detailOrder && (
          <Spin spinning={detailLoading}>
            <Space direction="vertical" size={20} style={{ width: '100%' }}>
              <Descriptions title="基本信息" column={2} bordered size="small">
                <Descriptions.Item label="工单号" span={2}>
                  {detailOrder.number}
                </Descriptions.Item>
                <Descriptions.Item label="工单状态">
                  <Tag color={ORDER_STATUS_COLORS[detailOrder.state]}>
                    {detailOrder.state}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="维修师傅">
                  {detailOrder.workerName || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="报修内容">
                  {detailOrder.fault}
                </Descriptions.Item>
                <Descriptions.Item label="服务规格">
                  {detailOrder.service || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="预约时间">
                  {detailOrder.date} {detailOrder.slot}
                </Descriptions.Item>
                <Descriptions.Item label="创建时间">
                  {formatBeijingDateTime(detailOrder.createdAt)}
                </Descriptions.Item>
              </Descriptions>

              <Descriptions title="客户信息" column={2} bordered size="small">
                <Descriptions.Item label="所属单位" span={2}>
                  {detailOrder.org}
                </Descriptions.Item>
                <Descriptions.Item label="联系人">
                  {detailOrder.person || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="联系电话">
                  {detailOrder.phone || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="服务地址" span={2}>
                  {detailOrder.address || '—'}
                </Descriptions.Item>
              </Descriptions>

              <Card size="small" title="故障描述">
                <Typography.Paragraph style={{ marginBottom: 0 }}>
                  {detailOrder.desc || detailOrder.fault}
                </Typography.Paragraph>
              </Card>

              <Card size="small" title="处理进度">
                <Steps size="small" {...progressSteps(detailOrder)} />
              </Card>
            </Space>
          </Spin>
        )}
      </Drawer>

      {/* Create Order Modal */}
      <Modal
        title="运营代建工单"
        open={createOpen}
        width={680}
        confirmLoading={createBusy}
        onOk={handleCreateSubmit}
        onCancel={() => !createBusy && setCreateOpen(false)}
        okText="提交建单"
      >
        <Form form={createForm} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="orgId"
            label="所属客户单位"
            rules={[{ required: true, message: '请选择客户单位' }]}
            extra={
              selectedClient
                ? selectedClient.approval
                  ? '该单位开启审批：建单后需单位管理员审批，通过后进入待派单。'
                  : '该单位免审批：建单后直接进入待派单。'
                : undefined
            }
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="请选择启用的客户单位"
              options={activeClients.map((c) => ({
                label: `${c.name}（${c.id}）`,
                value: c.id,
              }))}
            />
          </Form.Item>

          <Space style={{ display: 'flex' }} size={16}>
            <Form.Item
              name="contactName"
              label="联系人"
              style={{ flex: 1 }}
              rules={[{ required: true, message: '请输入联系人' }]}
            >
              <Input maxLength={20} placeholder="联系人姓名" />
            </Form.Item>
            <Form.Item
              name="contactPhone"
              label="联系电话"
              style={{ flex: 1 }}
              rules={[
                { required: true, message: '请输入 11 位手机号' },
                { pattern: /^[0-9]{11}$/, message: '请输入 11 位数字手机号' },
              ]}
            >
              <Input maxLength={11} placeholder="11 位手机号" />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={16}>
            <Form.Item
              name="addressName"
              label="服务地址（园区/校区/街道）"
              style={{ flex: 1 }}
              rules={[{ required: true, message: '请输入服务地址' }]}
            >
              <Input maxLength={80} placeholder="例如：大学城校区" />
            </Form.Item>
            <Form.Item
              name="addressDetail"
              label="详细地址（楼栋/房间号）"
              style={{ flex: 1 }}
              rules={[{ required: true, message: '请输入详细地址' }]}
            >
              <Input maxLength={80} placeholder="例如：第一教学楼 302" />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={16}>
            <Form.Item
              name="itemId"
              label="服务项目"
              style={{ flex: 1 }}
              rules={[{ required: true, message: '请选择服务项目' }]}
            >
              <Select
                placeholder="请选择服务项目"
                onChange={(val) => {
                  setSelectedItemId(val);
                  createForm.setFieldValue('variantId', undefined);
                }}
                options={catalogOptions.map((item) => ({
                  label: `${item.category} · ${item.name}`,
                  value: item.id,
                }))}
              />
            </Form.Item>
            <Form.Item
              name="variantId"
              label="服务规格"
              style={{ flex: 1 }}
              rules={[{ required: true, message: '请选择服务规格' }]}
            >
              <Select
                disabled={!selectedItemId}
                placeholder="请选择服务规格"
                options={variantOptions.map((v) => ({
                  label: v.name,
                  value: v.id,
                }))}
              />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={16}>
            <Form.Item
              name="date"
              label="预约日期（北京时间）"
              style={{ flex: 1 }}
              rules={[{ required: true, message: '请选择日期' }]}
            >
              <Select
                value={selectedDate}
                onChange={(val) => {
                  setSelectedDate(val);
                  loadSlots(val);
                }}
                options={dateChoices.map((d) => ({ label: d, value: d }))}
              />
            </Form.Item>
            <Form.Item
              name="slotKey"
              label="预约时段"
              style={{ flex: 1 }}
              rules={[{ required: true, message: '请选择可约时段' }]}
            >
              <Select
                loading={slotsLoading}
                disabled={!slots.length}
                placeholder={
                  slotsLoading
                    ? '正在读取排班...'
                    : slots.length
                      ? '请选择时段'
                      : '当日暂无可约时段'
                }
                options={slots.map((s) => ({ label: s, value: s }))}
              />
            </Form.Item>
          </Space>

          {slotError && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
              message={slotError}
              action={
                <Button size="small" onClick={() => loadSlots(selectedDate)}>
                  重试
                </Button>
              }
            />
          )}

          <Form.Item
            name="faultDesc"
            label="故障描述"
            rules={[{ required: true, message: '请填写故障现象和注意事项' }]}
          >
            <Input.TextArea
              rows={3}
              maxLength={500}
              showCount
              placeholder="请输入故障现象和需要注意的事项"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Dispatch / Reassign Modal */}
      <Modal
        title={dispatchOrder?.worker ? '改派师傅' : '手动派单'}
        open={Boolean(dispatchOrder)}
        confirmLoading={dispatchBusy}
        onOk={handleDispatchSubmit}
        onCancel={() => !dispatchBusy && setDispatchOrder(null)}
        okText={dispatchOrder?.worker ? '确认改派' : '确认派单'}
      >
        {dispatchOrder && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Card size="small" style={{ background: '#f8fafc' }}>
              <Space direction="vertical" size={4}>
                <Space>
                  <Typography.Text strong>
                    {dispatchOrder.fault}
                  </Typography.Text>
                  <Tag color={ORDER_STATUS_COLORS[dispatchOrder.state]}>
                    {dispatchOrder.state}
                  </Tag>
                </Space>
                <Typography.Text type="secondary">
                  {dispatchOrder.org} · {dispatchOrder.address}
                </Typography.Text>
                <Typography.Text type="secondary">
                  预约：{dispatchOrder.date} {dispatchOrder.slot}
                  {dispatchOrder.workerName
                    ? ` ｜ 当前师傅：${dispatchOrder.workerName}`
                    : ''}
                </Typography.Text>
              </Space>
            </Card>

            <div>
              <Typography.Text
                strong
                style={{ display: 'block', marginBottom: 8 }}
              >
                选择符合资质的在用师傅
              </Typography.Text>
              {!candidateWorkers.length ? (
                <Alert
                  type="warning"
                  showIcon
                  message="暂无符合当前工单资质要求的候选师傅"
                />
              ) : (
                <Radio.Group
                  style={{ width: '100%' }}
                  value={dispatchWorkerId}
                  onChange={(e) => setDispatchWorkerId(e.target.value)}
                >
                  <Space direction="vertical" style={{ width: '100%' }}>
                    {candidateWorkers.map((w) => {
                      const count = workloadOf(w.id);
                      return (
                        <Radio
                          key={w.id}
                          value={w.id}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            border: '1px solid #e2e8f0',
                            borderRadius: 8,
                          }}
                        >
                          <Space>
                            <Typography.Text strong>{w.name}</Typography.Text>
                            <Typography.Text type="secondary">
                              {w.phone || ''}
                            </Typography.Text>
                            <Tag color={count ? 'blue' : 'green'}>
                              {count ? `在手 ${count} 单` : '空闲'}
                            </Tag>
                          </Space>
                        </Radio>
                      );
                    })}
                  </Space>
                </Radio.Group>
              )}
            </div>

            <div>
              <Typography.Text
                strong
                style={{ display: 'block', marginBottom: 6 }}
              >
                {dispatchOrder.worker ? '改派原因（必填）' : '派单备注（可选）'}
              </Typography.Text>
              <Input.TextArea
                rows={3}
                maxLength={500}
                showCount
                value={dispatchNote}
                onChange={(e) => setDispatchNote(e.target.value)}
                placeholder={
                  dispatchOrder.worker
                    ? '请填写改派原因'
                    : '可填写上门前的注意事项'
                }
              />
            </div>
          </Space>
        )}
      </Modal>
    </PageContainer>
  );
};

export default OrdersPage;
