/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  isPredefined: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  roleId: string;
  email: string;
  title: string;
}

export const ALL_PERMISSIONS = [
  // Inventory Module Permissions
  { key: 'inventory:view', category: 'Inventory', label: 'View Inventory & SKUs', desc: 'Read-only access to asset lists and metrics' },
  { key: 'inventory:create', category: 'Inventory', label: 'Onboard Material SKU', desc: 'Create and specify brand new products' },
  { key: 'inventory:edit', category: 'Inventory', label: 'Adjust Warehouse Stock', desc: 'Direct audit overrides, specify cost thresholds' },
  { key: 'inventory:delete', category: 'Inventory', label: 'Discontinue Product', desc: 'Archive and vaporize existing records' },

  // Invoicing Module Permissions
  { key: 'invoicing:view', category: 'Invoices', label: 'View Receivables', desc: 'Read active customer contracts' },
  { key: 'invoicing:create', category: 'Invoices', label: 'Raise Customer Invoice', desc: 'Generate and configure line item billing drafts' },
  { key: 'invoicing:status', category: 'Invoices', label: 'Transition Invoices', desc: 'Mark draft as Sent, or Sent as Paid' },
  { key: 'invoicing:delete', category: 'Invoices', label: 'Void Invoice Referrals', desc: 'Purge billing records out of standard logs' },

  // Finance Module Permissions
  { key: 'finance:view', category: 'Finance', label: 'View Ledgers & Cash Flow', desc: 'View bank balances and transaction journals' },
  { key: 'finance:create_transaction', category: 'Finance', label: 'Add Ledger Posting', desc: 'Manually debit/credit general cash balances' },
  { key: 'finance:reports', category: 'Finance', label: 'Auditable Statements', desc: 'Examine detailed dynamic Profit & Loss and Balance Sheet models' },

  // HR Workforce Module Permissions
  { key: 'staff:view', category: 'Staff', label: 'View Workforce Roster', desc: 'Browse the employee listings and payroll expenses' },
  { key: 'staff:create', category: 'Staff', label: 'Onboard Personnel', desc: 'Draft and hire personnel with defined salaries' },
  { key: 'staff:status', category: 'Staff', label: 'Grant Employee Leave', desc: 'Durable status shifts (Leave/Active/Audit)' },
  { key: 'staff:delete', category: 'Staff', label: 'Offboard Contracts', desc: 'Terminate and clear employee contract cards' },

  // Access Control Permissions
  { key: 'access_control:manage', category: 'Admin', label: 'Regulate Permissions', desc: 'Create custom corporate profiles and mutate permissions' }
];

export const initialRoles: Role[] = [
  {
    id: 'admin',
    name: 'Administrator',
    description: 'Full unmitigated root control over all SME corporate departments.',
    permissions: ALL_PERMISSIONS.map(p => p.key),
    isPredefined: true
  },
  {
    id: 'sales',
    name: 'Sales Rep',
    description: 'Focused on dispatch lists, invoice pipelines, and raw customer fulfillment.',
    permissions: [
      'inventory:view',
      'invoicing:view',
      'invoicing:create',
      'invoicing:status',
      'invoicing:delete'
    ],
    isPredefined: true
  },
  {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    description: 'Responsible for safety stock thresholds, supplier orders, and SKU counts.',
    permissions: [
      'inventory:view',
      'inventory:create',
      'inventory:edit',
      'inventory:delete',
      'invoicing:view'
    ],
    isPredefined: true
  },
  {
    id: 'finance',
    name: 'Finance Controller',
    description: 'Responsible for cash liquidity, bank ledger credit reconciliation, and taxes.',
    permissions: [
      'inventory:view',
      'invoicing:view',
      'invoicing:status',
      'finance:view',
      'finance:create_transaction',
      'finance:reports',
      'staff:view'
    ],
    isPredefined: true
  }
];

export const initialTestUsers: UserProfile[] = [
  {
    id: 'usr-1',
    name: 'Sarah Jenkins',
    roleId: 'admin',
    email: 'sarah.jenkins@kingswaygroup.co.uk',
    title: 'Chief Operating Officer & Admin'
  },
  {
    id: 'usr-2',
    name: 'Sophie Vance',
    roleId: 'sales',
    email: 'sophie.vance@kingswaygroup.co.uk',
    title: 'Senior Sales Representative'
  },
  {
    id: 'usr-3',
    name: 'Arjun Mehta',
    roleId: 'inventory_manager',
    email: 'arjun.mehta@kingswaygroup.co.uk',
    title: 'Lead Space Operations Logistics'
  },
  {
    id: 'usr-4',
    name: 'Fiona Sterling',
    roleId: 'finance',
    email: 'fiona.sterling@kingswaygroup.co.uk',
    title: 'Senior Trust Financial Advisor'
  }
];

export interface DashboardWidgetConfig {
  id: string;
  title: string;
  category: string;
  description: string;
  rolesRecommended: string[]; // Role IDs recommended for
}

export const ALL_DASHBOARD_WIDGETS: DashboardWidgetConfig[] = [
  {
    id: 'financial_chart',
    title: 'Real-Time Financial Revenue',
    category: 'Finance',
    description: '12-month rolling P&L trend line and visual expense breakdown.',
    rolesRecommended: ['admin', 'finance']
  },
  {
    id: 'net_cash_flow',
    title: 'Accounts Receivable & Cash Flow',
    category: 'Finance',
    description: 'Quick metrics on receivables, overdue invoicing and base ledger health.',
    rolesRecommended: ['admin', 'finance', 'sales']
  },
  {
    id: 'low_stock_alerts',
    title: 'Inventory Low Stock Alerts',
    category: 'Inventory',
    description: 'Highlights supply chain warnings below critical safety threshold floor.',
    rolesRecommended: ['admin', 'inventory_manager']
  },
  {
    id: 'pending_invoices',
    title: 'Pending Invoices',
    category: 'Sales',
    description: 'Detailed list of invoices awaiting client funds clearance.',
    rolesRecommended: ['admin', 'finance', 'sales']
  },
  {
    id: 'staff_capacity',
    title: 'Staff Headcount Status',
    category: 'HR',
    description: 'FTE payroll indicators and safe contract limits tracking.',
    rolesRecommended: ['admin', 'finance']
  },
  {
    id: 'quick_actions',
    title: 'Quick Action Portal',
    category: 'General',
    description: 'Direct shortcuts to generate transactions or jump views prompt.',
    rolesRecommended: ['admin', 'sales', 'inventory_manager']
  },
  {
    id: 'sales_performance',
    title: 'Sales & Inventory Velocity',
    category: 'Sales',
    description: 'Velocity matrix indicating item dispatch counts.',
    rolesRecommended: ['admin', 'sales', 'inventory_manager']
  }
];
