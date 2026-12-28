import type {
  AdminProfile,
  CatalogCategory,
  CatalogItem,
  CatalogVariant,
  ClientOrg,
  DailyTrendItem,
  InviteRecord,
  IssuedInvite,
  Occupation,
  OperatorAccount,
  OrderStatusKey,
  OrgDetail,
  OrgMember,
  OverviewStats,
  PermissionCode,
  ReportRow,
  TodoItem,
  WorkOrderRow,
  WorkerItem,
} from './types';

export const DEMO_TODAY = '2026-12-20';

export const DEMO_ADMIN: AdminProfile = {
  _id: 'admin-demo-1',
  username: '陈晓（演示超管）',
  role: 'super_admin',
  status: 'active',
  permissions: [
    'order:manage',
    'org:manage',
    'worker:audit',
    'catalog:manage',
    'inventory:manage',
    'billing:manage',
  ],
  reserved_phone_masked: '138****0000',
  wechat_bound: true,
};

const STATE_TO_KEY: Record<string, OrderStatusKey> = {
  待审批: 'pending_org_approval',
  已驳回: 'org_rejected',
  待派单: 'pending_dispatch',
  待维修: 'assigned',
  维修中: 'in_progress',
  已暂停: 'paused',
  已完成: 'completed',
  已取消: 'cancelled',
  无法服务: 'unable_to_serve',
};

const FAULT_DESCRIPTIONS: Record<string, string> = {
  空调漏水: '空调室内机滴水，制冷效果较差。',
  空调不制冷: '开机后只有送风，调低温度后仍不制冷。',
  空调保养: '清洁滤网，检查排水和制冷情况。',
  室内机异响: '室内机运行时有持续的异响。',
  空调异响: '开机后风口有异响。',
  空调清洗: '清洗空调室内机和滤网。',
  制冷效果差: '设备运行一小时后，室内温度仍然较高。',
  外机噪声大: '室外机工作时噪声明显。',
};

interface DemoState {
  clients: Array<ClientOrg & { inviteCode: string }>;
  members: Record<string, OrgMember[]>;
  managerInvites: Record<string, InviteRecord[]>;
  workers: WorkerItem[];
  orders: WorkOrderRow[];
  occupations: Occupation[];
  categories: CatalogCategory[];
  items: CatalogItem[];
  variants: CatalogVariant[];
  operators: OperatorAccount[];
  nextOrgNum: number;
}

function createInitialDemoState(): DemoState {
  const clients: Array<ClientOrg & { inviteCode: string }> = [
    {
      id: '1001',
      name: '广东外语外贸大学',
      active: true,
      approval: true,
      type: 'school',
      self: false,
      cycle: 'monthly',
      person: '张老师',
      phone: '13800001001',
      inviteCode: 'GDUFS2026001',
    },
    {
      id: '1002',
      name: '华南师范大学',
      active: true,
      approval: false,
      type: 'school',
      self: true,
      cycle: 'monthly',
      person: '李老师',
      phone: '13800001002',
      inviteCode: 'SCNU20260002',
    },
    {
      id: '1003',
      name: '中山大学',
      active: true,
      approval: true,
      type: 'school',
      self: false,
      cycle: 'quarterly',
      person: '周老师',
      phone: '13800001003',
      inviteCode: 'SYSU20260003',
    },
    {
      id: '1004',
      name: '广州大学',
      active: true,
      approval: false,
      type: 'school',
      self: false,
      cycle: 'monthly',
      person: '林老师',
      phone: '13800001004',
      inviteCode: 'GZHU20260004',
    },
  ];

  const workers: WorkerItem[] = [
    {
      id: 'w0',
      name: '张师傅',
      phone: '13800005678',
      area: '天河区',
      occupations: ['HVAC_REPAIR', 'ELECTRICIAN'],
      active: true,
      auditStatus: 'approved',
      accountStatus: 'active',
    },
    {
      id: 'w1',
      name: '李师傅',
      phone: '13900008431',
      area: '海珠区',
      occupations: ['HVAC_REPAIR', 'HIGH_ALTITUDE'],
      active: true,
      auditStatus: 'approved',
      accountStatus: 'active',
    },
    {
      id: 'w2',
      name: '陈师傅',
      phone: '13600002016',
      area: '天河区',
      occupations: ['HVAC_REPAIR'],
      active: true,
      auditStatus: 'approved',
      accountStatus: 'active',
    },
    {
      id: 'w3',
      name: '王师傅',
      phone: '13800001234',
      area: '番禺区',
      occupations: ['HVAC_REPAIR', 'ELECTRICIAN', 'HIGH_ALTITUDE'],
      active: true,
      auditStatus: 'approved',
      accountStatus: 'active',
    },
  ];

  const samples: Array<
    [string, string, string, number, string, string, string, number | null]
  > = [
    ['K7M4Q9R2TX', '空调漏水', '待派单', 0, '第一教学楼302', '2026-12-20', '2026-12-22 10:00-12:00', null],
    ['R5H7A6T3NP', '空调不制冷', '待维修', 1, '石牌校区图书馆', '2026-12-20', '2026-12-21 09:00-11:00', 0],
    ['EP8R6DU4NF', '空调保养', '维修中', 0, '大学城校区宿舍楼', '2026-12-20', '2026-12-20 14:00-16:00', 1],
    ['M4B7H2TR6Y', '空调异响', '已完成', 2, '南校园办公楼', '2026-12-20', '2026-12-20 14:00-16:00', 3],
    ['U2BK4X5R7Q', '室内机异响', '待派单', 2, '南校园教学楼201', '2026-12-19', '2026-12-22 09:00-11:00', null],
    ['Y93DN6HPT8', '空调漏水', '待派单', 0, '第一教学楼302', '2026-12-19', '2026-12-21 10:00-12:00', null],
    ['T3XN5D9K7B', '空调不制冷', '待维修', 1, '石牌校区图书馆', '2026-12-19', '2026-12-21 16:00-18:00', 0],
    ['P9R6TA4K7Y', '空调清洗', '已完成', 3, '行政楼305', '2026-12-18', '2026-12-20 14:00-16:00', 3],
    ['K7L2R8N6C4', '制冷效果差', '维修中', 1, '石牌校区第一教学楼302', '2026-12-18', '2026-12-20 10:00-12:00', 2],
    ['W3J6H5S9Q7', '外机噪声大', '已取消', 0, '白云山校区行政楼305', '2026-12-18', '2026-12-20 09:00-11:00', null],
    ['J8F4T7R3YX', '空调清洗', '待维修', 3, '教学楼201', '2026-12-18', '2026-12-21 14:00-16:00', 1],
    ['K8R6L5D2P4', '空调保养', '已完成', 2, '南校园图书馆二楼', '2026-12-17', '2026-12-20 14:00-16:00', 3],
    ['RU4V6H79ME', '空调保养', '维修中', 0, '第一教学楼302', '2026-12-16', '2026-12-19 10:00-12:00', 1],
    ['W39F2DB7NX', '室内机异响', '维修中', 0, '大学城校区图书馆三楼', '2026-12-16', '2026-12-18 10:00-12:00', 2],
    ['F2D6JR8QV7', '空调清洗', '已完成', 2, '南校园行政楼305', '2026-12-16', '2026-12-17 10:00-12:00', 0],
    ['B6U4P3YC7X', '空调漏水', '已完成', 3, '第一教学楼302', '2026-12-16', '2026-12-17 14:00-16:00', 3],
    ['Y8V5R2TP9J', '空调异响', '已取消', 3, '行政楼201', '2026-12-16', '2026-12-18 10:00-12:00', null],
    ['T7E9Q3DL5J', '空调保养', '已完成', 1, '石牌校区办公楼', '2026-12-15', '2026-12-16 10:00-12:00', 0],
    ['V9B7M6E2WY', '空调漏水', '已取消', 0, '第一教学楼302', '2026-12-15', '2026-12-15 10:00-12:00', null],
    ['Y3D6NX8B7P', '空调漏水', '已完成', 0, '白云山校区教学楼102', '2026-12-14', '2026-12-15 09:00-11:00', 3],
    ['D6T5L4F2Q9', '空调保养', '已完成', 3, '图书馆三楼', '2026-12-14', '2026-12-15 14:00-16:00', 1],
    ['P6F7L9A2XN', '制冷效果差', '已完成', 2, '南校园教学楼301', '2026-12-14', '2026-12-14 09:00-11:00', 2],
    ['H8V7K6P3CM', '空调不制冷', '已完成', 1, '石牌校区图书馆', '2026-12-14', '2026-12-14 09:00-11:00', 0],
    ['M7B4F59APL', '空调不制冷', '待派单', 1, '石牌校区宿舍楼', '2026-12-13', '2026-12-21 16:00-18:00', null],
  ];

  const orders: WorkOrderRow[] = samples.map(
    ([suffix, fault, state, clientIdx, address, created, time, workerIdx]) => {
      const id = `WO${created.replaceAll('-', '')}${suffix}`;
      const client = clients[clientIdx];
      const worker = workerIdx === null ? undefined : workers[workerIdx];
      const [date, slot] = time.split(' ');
      return {
        id,
        number: id,
        statusKey: STATE_TO_KEY[state] ?? 'pending_dispatch',
        state,
        version: 1,
        client: client.id,
        org: client.name,
        worker: worker?.id ?? '',
        workerName: worker?.name ?? '',
        createdAt: Date.parse(`${created}T09:00:00+08:00`),
        date,
        slot,
        address,
        fault,
        service: `${fault} · 标准上门`,
        requirement: { codes: ['HVAC_REPAIR'], mode: 'all' },
        person: client.person ?? '',
        phone: client.phone ?? '',
        desc: FAULT_DESCRIPTIONS[fault] ?? fault,
      };
    },
  );

  const members: Record<string, OrgMember[]> = {
    '1001': [
      { _id: 'u-1001-1', name: '张老师', phone: '13800001001', org_role: 'org_admin' },
      { _id: 'u-1001-2', name: '何老师', phone: '13800001011', org_role: 'member' },
    ],
    '1002': [
      { _id: 'u-1002-1', name: '李老师', phone: '13800001002', org_role: 'org_admin' },
    ],
    '1003': [
      { _id: 'u-1003-1', name: '周老师', phone: '13800001003', org_role: 'org_admin' },
    ],
    '1004': [
      { _id: 'u-1004-1', name: '林老师', phone: '13800001004', org_role: 'org_admin' },
    ],
  };

  const now = Date.now();
  const managerInvites: Record<string, InviteRecord[]> = {
    '1001': [
      {
        _id: 'inv-m-1',
        issued_at: now - 3600000 * 48,
        expires_at: now - 3600000 * 24,
        used_at: now - 3600000 * 40,
      },
    ],
  };

  const occupations: Occupation[] = [
    { _id: 'occ-1', code: 'HVAC_REPAIR', name: '制冷与空调设备运行操作证', status: 'active' },
    { _id: 'occ-2', code: 'ELECTRICIAN', name: '低压电工作业证', status: 'active' },
    { _id: 'occ-3', code: 'HIGH_ALTITUDE', name: '高处安装维护拆除作业证', status: 'active' },
  ];

  const categories: CatalogCategory[] = [
    { _id: 'cat-1', name: '空调维修', sort_order: 1, status: 'active' },
    { _id: 'cat-2', name: '空调清洗', sort_order: 2, status: 'active' },
    { _id: 'cat-3', name: '空调保养', sort_order: 3, status: 'active' },
  ];

  const items: CatalogItem[] = [
    {
      _id: 'item-1',
      category_id: 'cat-1',
      name: '挂机/柜机故障检修',
      description: '漏水、不制冷、异响、制冷效果差排查与基础维修',
      sort_order: 1,
      status: 'active',
    },
    {
      _id: 'item-2',
      category_id: 'cat-2',
      name: '室内机深度清洗',
      description: '滤网、蒸发器及风轮高压清洗消毒',
      sort_order: 1,
      status: 'active',
    },
    {
      _id: 'item-3',
      category_id: 'cat-3',
      name: '多联机季度巡检保养',
      description: '排水系统检查、冷媒压力核验及电气安全检测',
      sort_order: 1,
      status: 'active',
    },
  ];

  const variants: CatalogVariant[] = [
    {
      _id: 'var-1',
      item_id: 'item-1',
      name: '1-2P 挂机标准检修',
      base_fee_fen: 12000,
      inspection_fee_fen: 5000,
      required_occupations: ['HVAC_REPAIR'],
      required_occupations_mode: 'all',
      status: 'active',
    },
    {
      _id: 'var-2',
      item_id: 'item-1',
      name: '3-5P 柜机/天花机检修',
      base_fee_fen: 18000,
      inspection_fee_fen: 6000,
      required_occupations: ['HVAC_REPAIR', 'ELECTRICIAN'],
      required_occupations_mode: 'all',
      status: 'active',
    },
    {
      _id: 'var-3',
      item_id: 'item-2',
      name: '挂机标准拆洗',
      base_fee_fen: 9800,
      inspection_fee_fen: 0,
      required_occupations: ['HVAC_REPAIR'],
      required_occupations_mode: 'any',
      status: 'active',
    },
    {
      _id: 'var-4',
      item_id: 'item-3',
      name: '单台内机保养套餐',
      base_fee_fen: 15000,
      inspection_fee_fen: 0,
      required_occupations: ['HVAC_REPAIR'],
      required_occupations_mode: 'all',
      status: 'active',
    },
  ];

  const operators: OperatorAccount[] = [
    {
      _id: 'op-1',
      username: 'dispatch_lin',
      role: 'ops',
      status: 'active',
      permissions: ['order:manage', 'worker:audit', 'org:manage'],
      reserved_phone_masked: '139****2048',
      wechat_bound: true,
      invitation: {
        _id: 'inv-op-1',
        issued_at: now - 86400000 * 5,
        expires_at: now - 86400000 * 4,
        used_at: now - 86400000 * 5 + 1800000,
      },
    },
    {
      _id: 'op-2',
      username: 'catalog_wu',
      role: 'ops',
      status: 'active',
      permissions: ['catalog:manage', 'inventory:manage'],
      reserved_phone_masked: '137****8812',
      wechat_bound: false,
      invitation: null,
    },
  ];

  return {
    clients,
    members,
    managerInvites,
    workers,
    orders,
    occupations,
    categories,
    items,
    variants,
    operators,
    nextOrgNum: 1005,
  };
}

let state: DemoState = createInitialDemoState();

export function resetDemoStore(): void {
  state = createInitialDemoState();
}

export function getDemoState(): DemoState {
  return state;
}

export function demoSummary(): OverviewStats {
  const counts: Record<OrderStatusKey, number> = {
    pending_org_approval: 0,
    org_rejected: 0,
    pending_dispatch: 0,
    assigned: 0,
    in_progress: 0,
    paused: 0,
    completed: 0,
    cancelled: 0,
    unable_to_serve: 0,
  };
  for (const order of state.orders) {
    counts[order.statusKey] = (counts[order.statusKey] ?? 0) + 1;
  }
  return {
    month_receivable_fen: 428600,
    month_company_retained_fen: 171440,
    settled_receivable_fen: 296000,
    unsettled_receivable_fen: 132600,
    pending_worker_fee_fen: 78200,
    pending_split_fen: 24000,
    order_counts: counts,
    open_todo_counts: {
      auto_dispatch_failed: counts.pending_dispatch,
    },
  };
}

export function demoTodos(): TodoItem[] {
  return state.orders
    .filter((o) => o.state === '待派单')
    .map((o) => ({
      _id: `todo-${o.id}`,
      type: 'auto_dispatch_failed',
      title: `待派单：${o.org} · ${o.fault}`,
      ref_id: o.id,
      created_at: o.createdAt,
      status: 'open',
    }));
}

export function demoTrend(): DailyTrendItem[] {
  const days = [
    '2026-12-14',
    '2026-12-15',
    '2026-12-16',
    '2026-12-17',
    '2026-12-18',
    '2026-12-19',
    '2026-12-20',
  ];
  return days.map((date) => {
    const order_count = state.orders.filter(
      (o) => new Date(o.createdAt + 8 * 3600000).toISOString().slice(0, 10) === date,
    ).length;
    const actual_completed_count = state.orders.filter(
      (o) => o.state === '已完成' && o.date === date,
    ).length;
    return { date, order_count, actual_completed_count };
  });
}

export function demoReport(group: 'Org' | 'Worker' | 'Category'): ReportRow[] {
  if (group === 'Org') {
    return state.clients.map((c) => {
      const list = state.orders.filter((o) => o.client === c.id);
      const completed = list.filter((o) => o.state === '已完成').length;
      return {
        org_id: c.id,
        order_count: list.length,
        completed_count: completed,
        completion_rate_bps: list.length
          ? Math.round((completed * 10000) / list.length)
          : 0,
        completed_amount_fen: completed * 18500,
      };
    });
  }
  if (group === 'Worker') {
    return state.workers.map((w) => {
      const list = state.orders.filter((o) => o.worker === w.id);
      const completed = list.filter((o) => o.state === '已完成').length;
      return {
        worker_id: w.id,
        order_count: list.length,
        completed_count: completed,
        completion_rate_bps: list.length
          ? Math.round((completed * 10000) / list.length)
          : 0,
        completed_amount_fen: completed * 18500,
      };
    });
  }
  return state.categories.map((cat, idx) => {
    const order_count = idx === 0 ? 14 : idx === 1 ? 5 : 5;
    const completed_count = idx === 0 ? 6 : idx === 1 ? 2 : 2;
    return {
      category_id: cat._id,
      category_name: cat.name,
      order_count,
      completed_count,
      completion_rate_bps: Math.round((completed_count * 10000) / order_count),
      completed_amount_fen: completed_count * 16800,
    };
  });
}

export function demoCreateOrder(payload: {
  orgId: string;
  variantId: string;
  date: string;
  slotKey: string;
  address: { name: string; detail: string };
  contact: { name: string; phone: string };
  faultDesc: string;
}): { number: string; state: string } {
  const client = state.clients.find((c) => c.id === payload.orgId);
  const variant = state.variants.find((v) => v._id === payload.variantId);
  const item = variant
    ? state.items.find((i) => i._id === variant.item_id)
    : undefined;
  const suffix = Math.random().toString(36).slice(2, 10).toUpperCase();
  const id = `WO${DEMO_TODAY.replaceAll('-', '')}${suffix}`;
  const statusKey: OrderStatusKey = client?.approval
    ? 'pending_org_approval'
    : 'pending_dispatch';
  const orderState = client?.approval ? '待审批' : '待派单';

  const row: WorkOrderRow = {
    id,
    number: id,
    statusKey,
    state: orderState,
    version: 1,
    client: payload.orgId,
    org: client?.name ?? payload.orgId,
    worker: '',
    workerName: '',
    createdAt: Date.parse(`${DEMO_TODAY}T11:30:00+08:00`),
    date: payload.date,
    slot: payload.slotKey,
    address: [payload.address.name, payload.address.detail].filter(Boolean).join(' '),
    fault: item?.name ?? '空调维修',
    service: [item?.name, variant?.name].filter(Boolean).join(' · '),
    requirement: {
      codes: variant?.required_occupations ?? [],
      mode: variant?.required_occupations_mode ?? 'all',
    },
    person: payload.contact.name,
    phone: payload.contact.phone,
    desc: payload.faultDesc,
  };
  state.orders = [row, ...state.orders];
  return { number: id, state: orderState };
}

export function demoDispatchOrder(
  orderId: string,
  workerId: string,
  note?: string,
): void {
  const worker = state.workers.find((w) => w.id === workerId);
  state.orders = state.orders.map((order) => {
    if (order.id !== orderId) return order;
    const isReassign = Boolean(order.worker);
    return {
      ...order,
      worker: workerId,
      workerName: worker?.name ?? workerId,
      statusKey: 'assigned',
      state: '待维修',
      version: order.version + 1,
      note: note || order.note,
      noteLabel: note ? (isReassign ? '改派原因' : '派单备注') : order.noteLabel,
    };
  });
}

export function demoSaveClient(operation: Record<string, any>): ClientOrg {
  if (operation.op === 'create') {
    const id = String(state.nextOrgNum++);
    const created: ClientOrg & { inviteCode: string } = {
      id,
      name: operation.name,
      active: (operation.status ?? 'active') === 'active',
      approval: Boolean(operation.requireApproval),
      type: operation.orgType ?? 'enterprise',
      self: Boolean(operation.allowSelfSelect),
      cycle: operation.billingCycle ?? 'monthly',
      inviteCode: operation.inviteCode || `YP${id}CODE`,
    };
    state.clients = [created, ...state.clients];
    state.members[id] = [];
    state.managerInvites[id] = [];
    return created;
  }

  let updated: ClientOrg | undefined;
  state.clients = state.clients.map((c) => {
    if (c.id !== operation.id) return c;
    const next = {
      ...c,
      ...(operation.name !== undefined ? { name: operation.name } : {}),
      ...(operation.orgType !== undefined ? { type: operation.orgType } : {}),
      ...(operation.allowSelfSelect !== undefined
        ? { self: Boolean(operation.allowSelfSelect) }
        : {}),
      ...(operation.requireApproval !== undefined
        ? { approval: Boolean(operation.requireApproval) }
        : {}),
      ...(operation.billingCycle !== undefined
        ? { cycle: operation.billingCycle }
        : {}),
      ...(operation.inviteCode !== undefined
        ? { inviteCode: operation.inviteCode }
        : {}),
      ...(operation.op === 'delete'
        ? { active: false }
        : operation.status !== undefined
          ? { active: operation.status === 'active' }
          : {}),
    };
    updated = next;
    return next;
  });

  if (!updated) throw new Error('单位不存在');
  return updated;
}

export function demoGetOrgDetail(orgId: string): OrgDetail {
  const found = state.clients.find((c) => c.id === orgId);
  if (!found) throw new Error('单位不存在');
  return {
    org_id: found.id,
    name: found.name,
    status: found.active ? 'active' : 'disabled',
    org_type: found.type,
    allow_self_select: found.self,
    require_approval: found.approval,
    billing_cycle: found.cycle,
    invite_code: found.inviteCode,
  };
}

export function demoIssueManagerInvite(
  orgId: string,
  renewId?: string,
): IssuedInvite {
  const now = Date.now();
  const code = `MGR-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const list = state.managerInvites[orgId] ?? [];
  if (renewId) {
    const updated: InviteRecord = {
      _id: renewId,
      issued_at: now,
      expires_at: now + 86400000,
      used_at: null,
    };
    state.managerInvites[orgId] = list.map((item) =>
      item._id === renewId ? updated : item,
    );
    return { ...updated, inviteCode: code };
  }
  const created: InviteRecord = {
    _id: `inv-m-${now}`,
    issued_at: now,
    expires_at: now + 86400000,
    used_at: null,
  };
  state.managerInvites[orgId] = [created, ...list];
  return { ...created, inviteCode: code };
}

export function demoCatalogCrud(
  kind: 'category' | 'item' | 'variant',
  payload: Record<string, any>,
): any {
  const id = payload.id || `${kind}-${Date.now()}`;
  if (kind === 'category') {
    if (payload.op === 'create') {
      const rec: CatalogCategory = {
        _id: id,
        name: payload.name,
        sort_order: payload.sortOrder ?? 0,
        status: payload.status ?? 'active',
      };
      state.categories = [...state.categories, rec];
      return rec;
    }
    state.categories = state.categories.map((c) =>
      c._id === payload.id
        ? {
            ...c,
            ...(payload.name !== undefined ? { name: payload.name } : {}),
            ...(payload.sortOrder !== undefined
              ? { sort_order: payload.sortOrder }
              : {}),
            ...(payload.op === 'delete'
              ? { status: 'disabled' }
              : payload.status !== undefined
                ? { status: payload.status }
                : {}),
          }
        : c,
    );
    return state.categories.find((c) => c._id === payload.id);
  }

  if (kind === 'item') {
    if (payload.op === 'create') {
      const rec: CatalogItem = {
        _id: id,
        category_id: payload.categoryId,
        name: payload.name,
        description: payload.description ?? '',
        cover_image: payload.coverImage ?? '',
        detail_images: payload.detailImages ?? [],
        sort_order: payload.sortOrder ?? 0,
        status: payload.status ?? 'active',
      };
      state.items = [...state.items, rec];
      return rec;
    }
    state.items = state.items.map((item) =>
      item._id === payload.id
        ? {
            ...item,
            ...(payload.categoryId !== undefined
              ? { category_id: payload.categoryId }
              : {}),
            ...(payload.name !== undefined ? { name: payload.name } : {}),
            ...(payload.description !== undefined
              ? { description: payload.description }
              : {}),
            ...(payload.coverImage !== undefined
              ? { cover_image: payload.coverImage }
              : {}),
            ...(payload.detailImages !== undefined
              ? { detail_images: payload.detailImages }
              : {}),
            ...(payload.sortOrder !== undefined
              ? { sort_order: payload.sortOrder }
              : {}),
            ...(payload.op === 'delete'
              ? { status: 'disabled' }
              : payload.status !== undefined
                ? { status: payload.status }
                : {}),
          }
        : item,
    );
    return state.items.find((i) => i._id === payload.id);
  }

  if (payload.op === 'create') {
    const rec: CatalogVariant = {
      _id: id,
      item_id: payload.itemId,
      name: payload.name,
      base_fee_fen: payload.baseFeeFen ?? 0,
      inspection_fee_fen: payload.inspectionFeeFen ?? 0,
      required_occupations: payload.requiredOccupations ?? [],
      required_occupations_mode: payload.requiredOccupationsMode ?? 'all',
      status: payload.status ?? 'active',
    };
    state.variants = [...state.variants, rec];
    return rec;
  }
  state.variants = state.variants.map((v) =>
    v._id === payload.id
      ? {
          ...v,
          ...(payload.itemId !== undefined ? { item_id: payload.itemId } : {}),
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.baseFeeFen !== undefined
            ? { base_fee_fen: payload.baseFeeFen }
            : {}),
          ...(payload.inspectionFeeFen !== undefined
            ? { inspection_fee_fen: payload.inspectionFeeFen }
            : {}),
          ...(payload.requiredOccupations !== undefined
            ? { required_occupations: payload.requiredOccupations }
            : {}),
          ...(payload.requiredOccupationsMode !== undefined
            ? { required_occupations_mode: payload.requiredOccupationsMode }
            : {}),
          ...(payload.op === 'delete'
            ? { status: 'disabled' }
            : payload.status !== undefined
              ? { status: payload.status }
              : {}),
        }
      : v,
  );
  return state.variants.find((v) => v._id === payload.id);
}

function maskPhone(phone?: string): string | undefined {
  if (!phone) return undefined;
  if (phone.length < 7) return phone;
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

export function demoChangeOperator(values: {
  op: 'create' | 'update' | 'delete';
  id?: string;
  username?: string;
  status?: 'active' | 'disabled';
  grants?: PermissionCode[];
  reservedPhone?: string;
}): any {
  if (values.op === 'delete') {
    state.operators = state.operators.filter((op) => op._id !== values.id);
    return { id: values.id };
  }
  if (values.op === 'create') {
    const created: OperatorAccount = {
      _id: `op-${Date.now()}`,
      username: values.username ?? '',
      role: 'ops',
      status: values.status ?? 'active',
      permissions: values.grants ?? [],
      reserved_phone_masked: maskPhone(values.reservedPhone),
      wechat_bound: false,
      invitation: null,
    };
    state.operators = [created, ...state.operators];
    return created;
  }
  state.operators = state.operators.map((op) =>
    op._id === values.id
      ? {
          ...op,
          ...(values.username !== undefined ? { username: values.username } : {}),
          ...(values.status !== undefined ? { status: values.status } : {}),
          ...(values.grants !== undefined ? { permissions: values.grants } : {}),
          ...(values.reservedPhone
            ? {
                reserved_phone_masked: maskPhone(values.reservedPhone),
                invitation: op.invitation
                  ? { ...op.invitation, expires_at: Date.now() - 1000 }
                  : null,
              }
            : {}),
        }
      : op,
  );
  return state.operators.find((op) => op._id === values.id);
}

export function demoIssueOperatorInvite(row: OperatorAccount): IssuedInvite {
  const now = Date.now();
  const code = `ADM-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const inv: InviteRecord = {
    _id: row.invitation?._id ?? `inv-op-${now}`,
    issued_at: now,
    expires_at: now + 86400000,
    used_at: null,
  };
  state.operators = state.operators.map((op) =>
    op._id === row._id ? { ...op, invitation: inv } : op,
  );
  return { ...inv, inviteCode: code };
}
