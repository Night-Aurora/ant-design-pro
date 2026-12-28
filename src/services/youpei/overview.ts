import type { OrderStatusKey, WorkOrderRow } from './types';

export const ORDER_STATUS_LABELS: Record<OrderStatusKey, string> = {
  pending_org_approval: '待审批',
  org_rejected: '已驳回',
  pending_dispatch: '待派单',
  assigned: '待维修',
  in_progress: '维修中',
  paused: '已暂停',
  completed: '已完成',
  cancelled: '已取消',
  unable_to_serve: '无法服务',
};

export const ORDER_STATUS_COLORS: Record<string, string> = {
  待审批: 'gold',
  已驳回: 'red',
  待派单: 'orange',
  待维修: 'blue',
  维修中: 'processing',
  已暂停: 'purple',
  已完成: 'success',
  已取消: 'default',
  无法服务: 'volcano',
};

export const PRIMARY_CHART_STATES = [
  '待派单',
  '待维修',
  '维修中',
  '已完成',
  '已取消',
] as const;

const ONE_DAY_MS = 86400000;

export function beijingDate(ms: number = Date.now()): string {
  return new Date(ms + 8 * 3600000).toISOString().slice(0, 10);
}

export function formatBeijingDateTime(ms?: number | null): string {
  if (!ms) return '—';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(ms);
}

const currencyFormatter = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
});

export function formatFen(fen?: number | null): string {
  return currencyFormatter.format((fen ?? 0) / 100);
}

export function filterOrdersByDate(
  orders: WorkOrderRow[],
  scope: string | undefined,
  today: string,
): WorkOrderRow[] {
  if (!scope) return orders;
  if (scope !== 'today') {
    return orders.filter((row) => row.date === scope);
  }
  const union = new Map<string, WorkOrderRow>();
  for (const row of orders) {
    if (row.date === today || beijingDate(row.createdAt) === today) {
      union.set(row.id, row);
    }
  }
  return [...union.values()];
}

export interface OverviewMetrics {
  days: Array<{ date: string; booked: number; created: number }>;
  overlap: number;
  total: number;
  today: Array<{ state: string; count: number; percent: string }>;
  all: Array<{ state: string; count: number }>;
}

export function computeOverview(
  orders: WorkOrderRow[],
  today: string,
): OverviewMetrics {
  const end = Date.parse(today);
  const days = new Map<string, { date: string; booked: number; created: number }>();
  for (let i = 6; i >= 0; i--) {
    const date = new Date(end - i * ONE_DAY_MS).toISOString().slice(0, 10);
    days.set(date, { date, booked: 0, created: 0 });
  }

  const totals = new Map<string, number>(
    PRIMARY_CHART_STATES.map((state) => [state, 0]),
  );

  for (const row of orders) {
    const booking = days.get(row.date);
    const creation = days.get(beijingDate(row.createdAt));
    if (booking) booking.booked += 1;
    if (creation) creation.created += 1;
    if (totals.has(row.state)) {
      totals.set(row.state, (totals.get(row.state) ?? 0) + 1);
    }
  }

  const current = filterOrdersByDate(orders, 'today', today);
  const counts = new Map<string, number>(
    PRIMARY_CHART_STATES.map((state) => [state, 0]),
  );
  let overlap = 0;

  for (const row of current) {
    counts.set(row.state, (counts.get(row.state) ?? 0) + 1);
    if (row.date === today && beijingDate(row.createdAt) === today) {
      overlap += 1;
    }
  }

  return {
    days: [...days.values()],
    overlap,
    total: current.length,
    today: Array.from(counts, ([state, count]) => ({
      state,
      count,
      percent: current.length
        ? `${((100 * count) / current.length).toFixed(1)}%`
        : '—',
    })),
    all: Array.from(totals, ([state, count]) => ({ state, count })),
  };
}
