export type PermissionCode =
  | 'order:manage'
  | 'org:manage'
  | 'worker:audit'
  | 'catalog:manage'
  | 'inventory:manage'
  | 'billing:manage';

export type AdminRole = 'super_admin' | 'ops';

export interface AdminProfile {
  _id: string;
  username: string;
  role: AdminRole;
  status?: 'active' | 'disabled';
  permissions: PermissionCode[];
  reserved_phone_masked?: string;
  wechat_bound?: boolean;
}

export type SessionMode = 'api' | 'demo';

export interface StoredSession {
  mode: SessionMode;
  apiBase: string;
  token: string;
  admin: AdminProfile;
}

export type OrderStatusKey =
  | 'pending_org_approval'
  | 'org_rejected'
  | 'pending_dispatch'
  | 'assigned'
  | 'in_progress'
  | 'paused'
  | 'completed'
  | 'cancelled'
  | 'unable_to_serve';

export interface WorkOrderRow {
  id: string;
  number: string;
  statusKey: OrderStatusKey;
  state: string;
  version: number;
  client: string;
  org: string;
  worker: string;
  workerName: string;
  createdAt: number;
  date: string;
  slot: string;
  address: string;
  fault: string;
  service: string;
  requirement: {
    codes: string[];
    mode: 'all' | 'any';
  };
  person: string;
  phone: string;
  desc: string;
  note?: string;
  noteLabel?: string;
}

export interface ClientOrg {
  id: string;
  name: string;
  active: boolean;
  approval: boolean;
  type: string;
  self: boolean;
  cycle: 'monthly' | 'quarterly';
  person?: string;
  phone?: string;
}

export interface OrgDetail {
  org_id: string;
  name: string;
  status: 'active' | 'disabled';
  org_type: string;
  allow_self_select: boolean;
  require_approval: boolean;
  billing_cycle: 'monthly' | 'quarterly';
  invite_code: string;
}

export interface OrgMember {
  _id: string;
  name?: string;
  phone?: string;
  org_role: 'org_admin' | 'member';
}

export interface InviteRecord {
  _id: string;
  issued_at: number;
  expires_at: number;
  used_at?: number | null;
}

export interface IssuedInvite extends InviteRecord {
  inviteCode: string;
}

export interface WorkerItem {
  id: string;
  name: string;
  phone?: string;
  area?: string;
  occupations: string[];
  active: boolean;
  auditStatus?: string;
  accountStatus?: string;
}

export interface ServiceOption {
  id: string;
  name: string;
  category: string;
  variants: Array<{ id: string; name: string }>;
}

export interface CatalogCategory {
  _id: string;
  name: string;
  sort_order: number;
  status: 'active' | 'inactive' | 'disabled';
}

export interface CatalogItem {
  _id: string;
  category_id: string;
  name: string;
  description?: string;
  cover_image?: string;
  detail_images?: string[];
  sort_order: number;
  status: 'active' | 'inactive' | 'disabled';
}

export interface CatalogVariant {
  _id: string;
  item_id: string;
  name: string;
  base_fee_fen: number;
  inspection_fee_fen: number;
  required_occupations?: string[];
  required_occupations_mode?: 'all' | 'any';
  status: 'active' | 'inactive' | 'disabled';
}

export interface Occupation {
  _id: string;
  code: string;
  name: string;
  status?: string;
}

export interface OverviewStats {
  month_receivable_fen: number;
  month_company_retained_fen: number;
  settled_receivable_fen: number;
  unsettled_receivable_fen: number;
  pending_worker_fee_fen: number;
  pending_split_fen: number;
  order_counts: Record<OrderStatusKey, number>;
  open_todo_counts?: Record<string, number>;
}

export interface TodoItem {
  _id: string;
  type: string;
  title: string;
  ref_id: string;
  created_at: number;
  status?: string;
}

export interface DailyTrendItem {
  date: string;
  order_count: number;
  actual_completed_count: number;
}

export interface ReportRow {
  org_id?: string;
  worker_id?: string;
  category_id?: string;
  category_name?: string;
  order_count: number;
  completed_count: number;
  completion_rate_bps: number;
  completed_amount_fen: number;
}

export interface OperatorAccount {
  _id: string;
  username: string;
  role: AdminRole;
  status: 'active' | 'disabled';
  permissions: PermissionCode[];
  reserved_phone_masked?: string;
  wechat_bound?: boolean;
  invitation?: InviteRecord | null;
}
