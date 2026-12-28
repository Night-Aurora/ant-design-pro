import type { AdminProfile, PermissionCode, SessionMode } from './types';

export const PERMISSION_LABELS: Record<PermissionCode, string> = {
  'order:manage': '工单管理',
  'org:manage': '客户单位管理',
  'worker:audit': '师傅审核管理',
  'catalog:manage': '服务目录管理',
  'inventory:manage': '库存管理',
  'billing:manage': '财务管理',
};

export const PERMISSION_LIST: Array<{
  code: PermissionCode;
  label: string;
}> = (Object.entries(PERMISSION_LABELS) as Array<[PermissionCode, string]>).map(
  ([code, label]) => ({ code, label }),
);

export interface AccessFlags {
  canLogin: boolean;
  canSuperAdmin: boolean;
  canOrders: boolean;
  canClients: boolean;
  canWorkers: boolean;
  canCatalog: boolean;
  canInventory: boolean;
  canBilling: boolean;
  canCreateOrder: boolean;
  canAssignOrder: boolean;
}

export function computeAccess(
  admin?: AdminProfile,
  mode?: SessionMode,
): AccessFlags {
  if (!admin) {
    return {
      canLogin: false,
      canSuperAdmin: false,
      canOrders: false,
      canClients: false,
      canWorkers: false,
      canCatalog: false,
      canInventory: false,
      canBilling: false,
      canCreateOrder: false,
      canAssignOrder: false,
    };
  }
  const isSuper = mode === 'demo' || admin.role === 'super_admin';
  const grants = new Set<PermissionCode>(admin.permissions ?? []);
  const canOrders = isSuper || grants.has('order:manage');
  const canClients = isSuper || grants.has('org:manage');
  const canWorkers = isSuper || grants.has('worker:audit');
  const canCatalog = isSuper || grants.has('catalog:manage');
  const canInventory = isSuper || grants.has('inventory:manage');
  const canBilling = isSuper || grants.has('billing:manage');

  return {
    canLogin: true,
    canSuperAdmin: isSuper,
    canOrders,
    canClients,
    canWorkers,
    canCatalog,
    canInventory,
    canBilling,
    canCreateOrder: canOrders && canClients && canCatalog,
    canAssignOrder: canOrders && canWorkers,
  };
}

export interface OperatorFormPayload {
  op: 'create' | 'update' | 'delete';
  id?: string;
  username?: string;
  password?: string;
  status?: 'active' | 'disabled';
  reservedPhone?: string;
  grants?: PermissionCode[];
}

export function diffOperatorChanges(
  form: OperatorFormPayload,
  originalGrants: PermissionCode[],
): OperatorFormPayload {
  const { grants = [], ...fields } = form;
  if (
    form.op === 'update' &&
    grants.length === originalGrants.length &&
    grants.every((code) => originalGrants.includes(code))
  ) {
    return fields;
  }
  return { ...fields, grants };
}
