import { describe, expect, it } from 'vitest';
import access from './access';

describe('youpei access', () => {
  it('grants full access to super_admin', () => {
    const result = access({
      mode: 'api',
      currentUser: {
        _id: 'admin-1',
        username: 'root',
        role: 'super_admin',
        permissions: [],
      },
    });
    expect(result.canLogin).toBe(true);
    expect(result.canSuperAdmin).toBe(true);
    expect(result.canOrders).toBe(true);
    expect(result.canCreateOrder).toBe(true);
    expect(result.canAssignOrder).toBe(true);
    expect(result.canInventory).toBe(true);
    expect(result.canBilling).toBe(true);
  });

  it('computes combined permissions for ops admin accurately', () => {
    const result = access({
      mode: 'api',
      currentUser: {
        _id: 'op-1',
        username: 'dispatch',
        role: 'ops',
        permissions: ['order:manage', 'worker:audit'],
      },
    });
    expect(result.canSuperAdmin).toBe(false);
    expect(result.canOrders).toBe(true);
    expect(result.canWorkers).toBe(true);
    expect(result.canAssignOrder).toBe(true);
    expect(result.canCreateOrder).toBe(false);
    expect(result.canClients).toBe(false);
    expect(result.canCatalog).toBe(false);
  });

  it('denies all permissions when not logged in', () => {
    const result = access(undefined);
    expect(result.canLogin).toBe(false);
    expect(result.canOrders).toBe(false);
    expect(result.canSuperAdmin).toBe(false);
  });
});
