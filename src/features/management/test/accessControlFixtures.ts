import type {
  AccessControlOverviewResponse,
  AccessControlUserDetail,
  AccessControlUserListItem,
  AccessRoleCompareResponse,
} from '../types/accessControl.type'

export const accessOverviewFixture: AccessControlOverviewResponse = {
  generated_at: '2026-09-07T18:00:00+00:00',
  users: {
    total_active: 10,
    inactive: 2,
    employees: 11,
    client_users: 1,
    without_roles: 1,
    employees_without_department: 1,
    with_direct_permissions: 3,
    with_multiple_roles: 2,
  },
  privileged_roles: {
    managers: 1,
    admins: 1,
    super_admins: 1,
    developers: 1,
    users_with_privileged_roles: 4,
  },
  warnings: {
    inactive_users_with_assignments: 1,
    users_with_department_role_mismatch: 1,
    users_with_access_warnings: 5,
  },
}

export const accessUserFixture: AccessControlUserListItem = {
  id: 22,
  name: 'أحمد محمد',
  email: 'ahmed@example.com',
  status: 1,
  user_type: 'employee',
  department: { id: 2, code: 'transport', name_ar: 'النقل', name_en: 'Transport' },
  roles: [{ id: 8, name: 'transport', privileged: false, system: true }],
  direct_permission_count: 1,
  effective_permission_count: 12,
  privileged: false,
  is_system_account: false,
  permission_bypass: false,
  permission_bypass_source: null,
  operational_assignment_count: 2,
  access_warnings: [
    { code: 'DIRECT_PERMISSIONS_PRESENT', severity: 'info', metadata: { count: 1 } },
  ],
}

export const inactiveAssignedUserFixture: AccessControlUserListItem = {
  id: 31,
  name: 'خالد المتوقف',
  email: 'khaled@example.com',
  status: 0,
  user_type: 'employee',
  department: { id: 1, code: 'operation', name_ar: 'التشغيل', name_en: 'Operation' },
  roles: [{ id: 9, name: 'accounts', privileged: false, system: true }],
  direct_permission_count: 0,
  effective_permission_count: 8,
  privileged: false,
  is_system_account: false,
  permission_bypass: false,
  permission_bypass_source: null,
  operational_assignment_count: 5,
  access_warnings: [
    {
      code: 'INACTIVE_USER_WITH_ASSIGNMENTS',
      severity: 'high',
      metadata: { assignment_count: 5, sample_shipment_ids: [101, 102] },
    },
  ],
}

export const systemAccountUserFixture: AccessControlUserListItem = {
  id: 1,
  name: 'مدير النظام الأعلى',
  email: 'root@example.com',
  status: 1,
  user_type: 'employee',
  department: null,
  roles: [{ id: 2, name: 'super-admin', privileged: true, system: true }],
  direct_permission_count: 0,
  effective_permission_count: 40,
  privileged: true,
  is_system_account: true,
  permission_bypass: true,
  permission_bypass_source: 'super-admin',
  operational_assignment_count: 0,
  access_warnings: [],
}

export const accessUserDetailFixture: AccessControlUserDetail = {
  identity: {
    id: 22,
    name: 'أحمد محمد',
    email: 'ahmed@example.com',
    status: 1,
    user_type: 'employee',
    department: { id: 2, code: 'transport', name_ar: 'النقل', name_en: 'Transport' },
    is_system_account: false,
    privileged: false,
  },
  roles: [{ id: 8, name: 'transport', privileged: false, system: true }],
  permission_bypass: false,
  permission_bypass_source: null,
  permission_bypass_sources: [],
  catalog_permissions_complete: true,
  permissions: {
    role_derived: ['shipments.index', 'users.index'],
    direct: ['users.index', 'shipments.destroy'],
    effective_catalog: ['shipments.destroy', 'shipments.index', 'users.index'],
    sources: [
      { permission: 'shipments.index', sources: [{ type: 'role', name: 'transport' }] },
      {
        permission: 'users.index',
        sources: [{ type: 'role', name: 'transport' }, { type: 'direct' }],
      },
      { permission: 'shipments.destroy', sources: [{ type: 'direct' }] },
    ],
    groups: [
      {
        resource: 'shipments',
        label_ar: 'الشحنات',
        permissions: [
          {
            name: 'shipments.index',
            label_ar: 'عرض الشحنات',
            sources: [{ type: 'role', name: 'transport' }],
          },
          {
            name: 'shipments.destroy',
            label_ar: 'حذف الشحنة',
            sources: [{ type: 'direct' }],
          },
        ],
      },
      {
        resource: 'users',
        label_ar: 'المستخدمون',
        permissions: [
          {
            name: 'users.index',
            label_ar: 'عرض المستخدمين',
            sources: [{ type: 'role', name: 'transport' }, { type: 'direct' }],
          },
        ],
      },
    ],
    direct_analysis: [
      { permission: 'users.index', redundant: true, already_via_roles: ['transport'] },
      { permission: 'shipments.destroy', redundant: false, already_via_roles: [] },
    ],
  },
  capabilities: {
    derived_from: 'catalog_slugs',
    complete: true,
    groups: {
      shipments: { view: true, create: false, update: false, delete: true, manage: true },
      users: { view: true, create: false, update: false, delete: false, manage: false },
    },
  },
  access_preview: {
    is_authoritative_simulation: false,
    kind: 'permission_and_context',
    department_context: { id: 2, code: 'transport' },
    assignee_dependent_capabilities: [
      {
        code: 'entry_stage_writes',
        requires_current_assignment: true,
        stage: 'transport',
        requires_eligible_department: 'transport',
        permission_examples: ['shipment-clearances.update'],
        note: 'Entry writes require current assignment',
      },
    ],
  },
  operational_assignment_count: 2,
  access_warnings: [
    { code: 'DIRECT_PERMISSIONS_PRESENT', severity: 'info', metadata: { count: 2 } },
  ],
}

export const superAdminDetailFixture: AccessControlUserDetail = {
  ...accessUserDetailFixture,
  identity: {
    id: 1,
    name: 'مدير النظام الأعلى',
    email: 'root@example.com',
    status: 1,
    user_type: 'employee',
    department: null,
    is_system_account: true,
    privileged: true,
  },
  roles: [{ id: 2, name: 'super-admin', privileged: true, system: true }],
  permission_bypass: true,
  permission_bypass_source: 'super-admin',
  permission_bypass_sources: ['super-admin'],
  catalog_permissions_complete: false,
  capabilities: {
    ...accessUserDetailFixture.capabilities,
    complete: false,
  },
  operational_assignment_count: 0,
  access_warnings: [],
}

export const twoRoleCompareFixture: AccessRoleCompareResponse = {
  roles: [
    { id: 4, name: 'manager', permission_count: 3 },
    { id: 3, name: 'admin', permission_count: 3 },
  ],
  permissions: [
    { permission: 'users.index', roles: ['manager', 'admin'] },
    { permission: 'users.destroy', roles: ['admin'] },
    { permission: 'management-access-control.view', roles: ['manager'] },
  ],
  comparison: {
    both: ['users.index'],
    only: {
      manager: ['management-access-control.view'],
      admin: ['users.destroy'],
    },
  },
}

export const fiveRoleCompareFixture: AccessRoleCompareResponse = {
  roles: [
    { id: 4, name: 'manager', permission_count: 2 },
    { id: 3, name: 'admin', permission_count: 2 },
    { id: 2, name: 'super-admin', permission_count: 2 },
  ],
  permissions: [
    { permission: 'users.index', roles: ['manager', 'admin', 'super-admin'] },
    { permission: 'users.destroy', roles: ['admin', 'super-admin'] },
    { permission: 'shipments.index', roles: ['manager', 'admin', 'super-admin'] },
  ],
}
