import { ApiError, callCloudFunction, listAllPages } from './client';
import {
  DEMO_ADMIN,
  DEMO_TODAY,
  demoCatalogCrud,
  demoChangeOperator,
  demoCreateOrder,
  demoDispatchOrder,
  demoGetOrgDetail,
  demoIssueManagerInvite,
  demoIssueOperatorInvite,
  demoReport,
  demoSaveClient,
  demoSummary,
  demoTodos,
  demoTrend,
  getDemoState,
} from './demoStore';
import { ORDER_STATUS_LABELS, beijingDate } from './overview';
import type { OperatorFormPayload } from './permissions';
import { loadSession } from './session';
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
  ReportRow,
  ServiceOption,
  TodoItem,
  WorkOrderRow,
  WorkerItem,
} from './types';

const FN_AUTH = 'fn-org-auth';
const FN_WORK = 'fn-work-order';
const FN_CATALOG = 'fn-catalog';
const FN_STATS = 'fn-notify-stats';

function isDemoMode(): boolean {
  return loadSession()?.mode === 'demo';
}

export function getEffectiveToday(): string {
  return isDemoMode() ? DEMO_TODAY : beijingDate();
}

export function generateMemberCode(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase();
  }
  return Math.random().toString(36).slice(2, 14).toUpperCase();
}

export function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `req-${crypto.randomUUID()}`;
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function adminLogin(
  apiBase: string,
  username: string,
  password: string,
): Promise<{ token: string; admin: AdminProfile }> {
  const health = await callCloudFunction<{ status: string }>(
    FN_AUTH,
    'health',
    {},
    { apiBase, token: null, skipAuthRedirect: true },
  );
  if (health?.status !== 'ok') {
    throw new ApiError('后台服务暂不可用');
  }
  return callCloudFunction<{ token: string; admin: AdminProfile }>(
    FN_AUTH,
    'admin.login',
    { username, password },
    { apiBase, token: null, skipAuthRedirect: true },
  );
}

export function demoLogin(): { token: string; admin: AdminProfile } {
  return {
    token: 'demo-session-token',
    admin: DEMO_ADMIN,
  };
}

export async function verifyStoredSession(
  apiBase: string,
  token: string,
): Promise<OverviewStats> {
  return callCloudFunction<OverviewStats>(
    FN_STATS,
    'stats.overview',
    {},
    { apiBase, token, skipAuthRedirect: true },
  );
}

function mapOrderRow(row: any): WorkOrderRow {
  const appointment = row.appointment ?? {};
  const service = row.service_snapshot ?? {};
  const statusKey = (row.status ?? 'pending_dispatch') as OrderStatusKey;
  const address =
    typeof appointment.address === 'string'
      ? appointment.address
      : [appointment.address?.name, appointment.address?.detail]
          .filter(Boolean)
          .join(' ');
  return {
    id: row._id,
    number: row.order_no,
    statusKey,
    state: ORDER_STATUS_LABELS[statusKey] ?? row.status,
    version: row.dispatch_version ?? 0,
    client: row.org_id ?? '',
    org: row.org_name ?? row.org_id ?? '',
    worker: row.worker_id ?? '',
    workerName: row.worker_name ?? '',
    createdAt: row.created_at ?? Date.now(),
    date: appointment.date ?? '',
    slot: appointment.slot_key ?? '',
    address,
    fault: row.fault_summary || service.item_name || '—',
    service: [service.item_name, service.variant_name].filter(Boolean).join(' · '),
    requirement: {
      codes: service.occupation_requirement?.codes ?? [],
      mode: service.occupation_requirement?.mode ?? 'all',
    },
    person: row.contact?.name ?? '',
    phone: row.contact?.phone ?? '',
    desc: row.fault_desc ?? '',
  };
}

function mapClientRow(row: any): ClientOrg {
  return {
    id: row.org_id,
    name: row.name,
    active: row.status === 'active',
    approval: Boolean(row.require_approval),
    type: row.org_type,
    self: Boolean(row.allow_self_select),
    cycle: row.billing_cycle ?? 'monthly',
  };
}

function deriveIdentifiers(
  orders: WorkOrderRow[],
  field: 'client' | 'worker',
): Array<{ id: string; name: string }> {
  const entries = new Map<string, string>();
  for (const row of orders) {
    const id = row[field];
    if (id) {
      entries.set(id, (field === 'client' ? row.org : row.workerName) || id);
    }
  }
  return Array.from(entries, ([id, name]) => ({ id, name }));
}

export async function fetchOrderDetail(orderId: string): Promise<WorkOrderRow> {
  if (isDemoMode()) {
    const found = getDemoState().orders.find((o) => o.id === orderId);
    if (!found) throw new ApiError('工单不存在', 'NOT_FOUND');
    return { ...found };
  }
  const raw = await callCloudFunction<any>(FN_WORK, 'admin.getDetail', {
    workOrderId: orderId,
  });
  return mapOrderRow(raw);
}

export async function fetchWorkspaceData(options: {
  canOrders: boolean;
  canClients: boolean;
  canWorkers: boolean;
}): Promise<{
  orders: WorkOrderRow[];
  clients: ClientOrg[];
  workers: WorkerItem[];
}> {
  if (isDemoMode()) {
    const st = getDemoState();
    return {
      orders: options.canOrders ? st.orders.map((o) => ({ ...o })) : [],
      clients: options.canClients ? st.clients.map((c) => ({ ...c })) : [],
      workers: options.canWorkers ? st.workers.map((w) => ({ ...w })) : [],
    };
  }

  const [rawOrders, rawOrgs, rawStaff] = await Promise.all([
    options.canOrders
      ? listAllPages<any>(FN_WORK, 'admin.listOrders')
      : Promise.resolve([]),
    options.canClients
      ? listAllPages<any>(FN_AUTH, 'org.crud', { op: 'list' })
      : Promise.resolve([]),
    options.canWorkers
      ? listAllPages<any>(FN_AUTH, 'worker.audit', { op: 'list' })
      : Promise.resolve([]),
  ]);

  const orders = rawOrders.map(mapOrderRow);
  const pending = orders.filter((row) => row.state === '待派单').slice(0, 5);
  await Promise.all(
    pending
      .filter((row) => !row.person)
      .map(async (row) => {
        try {
          const d = await fetchOrderDetail(row.id);
          row.person = d.person;
          row.phone = d.phone;
        } catch {
          // keep summary row if detail fetch fails
        }
      }),
  );

  const clients: ClientOrg[] = options.canClients
    ? rawOrgs.map(mapClientRow)
    : deriveIdentifiers(orders, 'client').map((c) => ({
        id: c.id,
        name: c.name,
        active: true,
        approval: false,
        type: 'enterprise',
        self: false,
        cycle: 'monthly',
      }));

  const workers: WorkerItem[] = options.canWorkers
    ? rawStaff.map((row) => ({
        id: row._id,
        name: row.name,
        phone: row.phone,
        occupations: row.approved_occupations ?? [],
        active:
          row.audit_status === 'approved' && row.account_status === 'active',
        auditStatus: row.audit_status,
        accountStatus: row.account_status,
      }))
    : deriveIdentifiers(orders, 'worker').map((w) => ({
        id: w.id,
        name: w.name,
        occupations: [],
        active: true,
      }));

  return { orders, clients, workers };
}

export async function fetchSummary(): Promise<OverviewStats> {
  if (isDemoMode()) return demoSummary();
  return callCloudFunction<OverviewStats>(FN_STATS, 'stats.overview', {});
}

export async function fetchTodos(): Promise<TodoItem[]> {
  if (isDemoMode()) return demoTodos();
  return listAllPages<TodoItem>(FN_STATS, 'todo.list', { status: 'open' });
}

export async function fetchTrend(today: string): Promise<DailyTrendItem[]> {
  if (isDemoMode()) return demoTrend();
  const periodStart = new Date(Date.parse(today) - 6 * 86400000)
    .toISOString()
    .slice(0, 10);
  const result = await callCloudFunction<{ daily: DailyTrendItem[] }>(
    FN_STATS,
    'stats.trend',
    { periodStart, periodEnd: today },
  );
  return result.daily ?? [];
}

export async function fetchReport(
  group: 'Org' | 'Worker' | 'Category',
): Promise<ReportRow[]> {
  if (isDemoMode()) return demoReport(group);
  return listAllPages<ReportRow>(FN_STATS, `stats.reportBy${group}`);
}

export async function fetchActiveServices(): Promise<ServiceOption[]> {
  if (isDemoMode()) {
    const st = getDemoState();
    const activeCats = new Map(
      st.categories
        .filter((c) => c.status === 'active')
        .map((c) => [c._id, c.name]),
    );
    const activeVars = new Map<string, Array<{ id: string; name: string }>>();
    for (const v of st.variants.filter((x) => x.status === 'active')) {
      const list = activeVars.get(v.item_id) ?? [];
      list.push({ id: v._id, name: v.name });
      activeVars.set(v.item_id, list);
    }
    return st.items
      .filter(
        (i) =>
          i.status === 'active' &&
          activeCats.has(i.category_id) &&
          activeVars.has(i._id),
      )
      .map((i) => ({
        id: i._id,
        name: i.name,
        category: activeCats.get(i.category_id) ?? '',
        variants: activeVars.get(i._id) ?? [],
      }));
  }

  const [categories, items, variants] = await Promise.all([
    listAllPages<CatalogCategory>(FN_CATALOG, 'category.crud', {
      op: 'list',
      status: 'active',
    }),
    listAllPages<CatalogItem>(FN_CATALOG, 'item.crud', {
      op: 'list',
      status: 'active',
    }),
    listAllPages<CatalogVariant>(FN_CATALOG, 'variant.crud', {
      op: 'list',
      status: 'active',
    }),
  ]);
  const catNames = new Map(categories.map((c) => [c._id, c.name]));
  const options = new Map<string, Array<{ id: string; name: string }>>();
  for (const variant of variants) {
    const list = options.get(variant.item_id) ?? [];
    list.push({ id: variant._id, name: variant.name });
    options.set(variant.item_id, list);
  }
  return items
    .filter((item) => catNames.has(item.category_id) && options.has(item._id))
    .map((item) => ({
      id: item._id,
      name: item.name,
      category: catNames.get(item.category_id) ?? '',
      variants: options.get(item._id) ?? [],
    }));
}

export async function fetchAvailableSlots(date: string): Promise<string[]> {
  if (isDemoMode()) {
    return ['09:00-11:00', '10:00-12:00', '14:00-16:00', '16:00-18:00'];
  }
  const rows = await listAllPages<{
    slot_key: string;
    capacity: number;
    booked_count: number;
  }>(FN_CATALOG, 'slot.list', { date });
  const now = Date.now();
  return rows
    .filter(
      (row) =>
        row.capacity > row.booked_count &&
        Date.parse(`${date}T${row.slot_key.slice(0, 5)}:00+08:00`) > now,
    )
    .map((row) => row.slot_key);
}

export async function createWorkOrder(
  payload: {
    orgId: string;
    variantId: string;
    date: string;
    slotKey: string;
    address: { name: string; detail: string };
    contact: { name: string; phone: string };
    faultDesc: string;
  },
  requestId: string,
): Promise<{ number: string; state: string }> {
  if (isDemoMode()) return demoCreateOrder(payload);
  const res = await callCloudFunction<{
    order_no: string;
    status: OrderStatusKey;
  }>(FN_WORK, 'admin.createOrder', payload, { requestId });
  return {
    number: res.order_no,
    state: ORDER_STATUS_LABELS[res.status] ?? res.status,
  };
}

export function eligibleWorkers(
  order: WorkOrderRow,
  workers: WorkerItem[],
): WorkerItem[] {
  const { codes, mode } = order.requirement ?? { codes: [], mode: 'all' };
  return workers.filter((worker) => {
    const hasCode = (code: string) => worker.occupations.includes(code);
    return (
      worker.active &&
      (!codes.length ||
        (mode === 'all' && codes.every(hasCode)) ||
        (mode === 'any' && codes.some(hasCode)))
    );
  });
}

export async function dispatchWorkOrder(
  order: WorkOrderRow,
  workerId: string,
  note?: string,
): Promise<void> {
  if (isDemoMode()) {
    demoDispatchOrder(order.id, workerId, note);
    return;
  }
  const payload = {
    workOrderId: order.id,
    workerId,
    dispatchVersion: order.version,
  };
  if (order.worker) {
    await callCloudFunction(FN_WORK, 'admin.reassignWorker', {
      ...payload,
      reason: note,
    });
  } else {
    await callCloudFunction(FN_WORK, 'admin.assignWorker', payload);
  }
}

export async function saveClient(
  operation: Record<string, any>,
): Promise<ClientOrg> {
  if (isDemoMode()) return demoSaveClient(operation);
  const res = await callCloudFunction<any>(FN_AUTH, 'org.crud', operation);
  return mapClientRow(res);
}

export async function fetchOrgDetail(orgId: string): Promise<OrgDetail> {
  if (isDemoMode()) return demoGetOrgDetail(orgId);
  return callCloudFunction<OrgDetail>(FN_AUTH, 'org.crud', {
    op: 'get',
    id: orgId,
  });
}

export async function updateOrgSettings(
  orgId: string,
  payload: Record<string, any>,
): Promise<OrgDetail> {
  if (isDemoMode()) {
    demoSaveClient({ op: 'update', id: orgId, ...payload });
    return demoGetOrgDetail(orgId);
  }
  return callCloudFunction<OrgDetail>(FN_AUTH, 'org.crud', {
    op: 'update',
    id: orgId,
    ...payload,
  });
}

export async function fetchOrgMembers(orgId: string): Promise<OrgMember[]> {
  if (isDemoMode()) {
    return (getDemoState().members[orgId] ?? []).map((m) => ({ ...m }));
  }
  return listAllPages<OrgMember>(FN_AUTH, 'org.crud', {
    op: 'members',
    id: orgId,
  });
}

export async function setOrgMemberRole(
  orgId: string,
  userId: string,
  orgRole: 'org_admin' | 'member',
): Promise<{ org_role: 'org_admin' | 'member' }> {
  if (isDemoMode()) {
    const list = getDemoState().members[orgId] ?? [];
    const target = list.find((m) => m._id === userId);
    if (target) target.org_role = orgRole;
    return { org_role: orgRole };
  }
  return callCloudFunction(FN_AUTH, 'org.crud', {
    op: 'setRole',
    id: orgId,
    userId,
    orgRole,
  });
}

export async function fetchManagerInvites(
  orgId: string,
): Promise<InviteRecord[]> {
  if (isDemoMode()) {
    return (getDemoState().managerInvites[orgId] ?? []).map((i) => ({ ...i }));
  }
  return listAllPages<InviteRecord>(FN_AUTH, 'invite.list', {
    type: 'org_admin',
    targetId: orgId,
  });
}

export async function issueManagerInvite(
  orgId: string,
  renewId?: string,
): Promise<IssuedInvite> {
  if (isDemoMode()) return demoIssueManagerInvite(orgId, renewId);
  return renewId
    ? callCloudFunction<IssuedInvite>(FN_AUTH, 'invite.renew', { id: renewId })
    : callCloudFunction<IssuedInvite>(FN_AUTH, 'invite.issue', {
        type: 'org_admin',
        targetId: orgId,
      });
}

export async function fetchCatalogRecords(canOccupations: boolean): Promise<{
  category: CatalogCategory[];
  item: CatalogItem[];
  variant: CatalogVariant[];
  occupations: Occupation[];
}> {
  if (isDemoMode()) {
    const st = getDemoState();
    return {
      category: st.categories.map((c) => ({ ...c })),
      item: st.items.map((i) => ({ ...i })),
      variant: st.variants.map((v) => ({ ...v })),
      occupations: canOccupations
        ? st.occupations.map((o) => ({ ...o }))
        : [],
    };
  }
  const [category, item, variant, occupations] = await Promise.all([
    listAllPages<CatalogCategory>(FN_CATALOG, 'category.crud', { op: 'list' }),
    listAllPages<CatalogItem>(FN_CATALOG, 'item.crud', { op: 'list' }),
    listAllPages<CatalogVariant>(FN_CATALOG, 'variant.crud', { op: 'list' }),
    canOccupations
      ? listAllPages<Occupation>(FN_AUTH, 'occupation.crud', { op: 'list' })
      : Promise.resolve([]),
  ]);
  return { category, item, variant, occupations };
}

export async function saveCatalogEntry(
  kind: 'category' | 'item' | 'variant',
  payload: Record<string, any>,
): Promise<any> {
  if (isDemoMode()) return demoCatalogCrud(kind, payload);
  return callCloudFunction(FN_CATALOG, `${kind}.crud`, payload);
}

export async function fetchOperators(): Promise<OperatorAccount[]> {
  if (isDemoMode()) {
    return getDemoState().operators.map((op) => ({ ...op }));
  }
  const accounts = await listAllPages<OperatorAccount>(FN_AUTH, 'admin.crud', {
    op: 'list',
  });
  return accounts.filter((account) => account.role === 'ops');
}

export async function changeOperator(
  values: OperatorFormPayload,
): Promise<any> {
  if (isDemoMode()) return demoChangeOperator(values);
  const { op, id, username, password, status, grants, reservedPhone } = values;
  const payload =
    op === 'delete'
      ? { op, id }
      : {
          op,
          id,
          username,
          status,
          grants,
          password: password || undefined,
          reservedPhone: reservedPhone || undefined,
          ...(op === 'create' ? { role: 'ops' } : {}),
        };
  return callCloudFunction(FN_AUTH, 'admin.crud', payload);
}

export async function issueOperatorInvite(
  row: OperatorAccount,
): Promise<IssuedInvite> {
  if (isDemoMode()) return demoIssueOperatorInvite(row);
  return row.invitation
    ? callCloudFunction<IssuedInvite>(FN_AUTH, 'invite.renew', {
        id: row.invitation._id,
      })
    : callCloudFunction<IssuedInvite>(FN_AUTH, 'invite.issue', {
        type: 'admin',
        targetId: row._id,
      });
}
