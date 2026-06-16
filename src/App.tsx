/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  initialProducts, 
  initialInvoices, 
  initialStaff, 
  initialTransactions, 
  initialSettings, 
  initialMonthlyAggregates,
  MonthlyAggregate
} from './data/mockData';
import { 
  Product, 
  Invoice, 
  StaffMember, 
  Transaction, 
  BusinessSettings, 
  InvoiceStatus,
  BomItem
} from './types';

// Roles Configuration Definitions
import { 
  initialRoles, 
  initialTestUsers, 
  Role, 
  UserProfile 
} from './data/rolesData';

// BOM data
import { initialBoms } from './data/initialBoms';

// Components
import DashboardView from './components/DashboardView';
import InventoryView from './components/InventoryView';
import InvoicingView from './components/InvoicingView';
import FinanceView from './components/FinanceView';
import StaffView from './components/StaffView';
import AccessControlView from './components/AccessControlView';
import BomManager from './components/BomManager';
import ReportsView from './components/ReportsView';

// Icons
import { 
  LayoutDashboard, 
  Boxes, 
  FileText, 
  Coins, 
  Users, 
  Sliders, 
  Shield,
  Building2,
  X,
  Plus,
  GitFork,
  BarChart3
} from 'lucide-react';

export default function App() {
  // 1. Roles & Active user profiles states
  const [roles, setRoles] = useState<Role[]>(() => {
    const saved = localStorage.getItem('erp_roles');
    return saved ? JSON.parse(saved) : initialRoles;
  });

  const [users, setUsers] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem('erp_users');
    return saved ? JSON.parse(saved) : initialTestUsers;
  });

  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('erp_current_user');
    return saved ? JSON.parse(saved) : initialTestUsers[0];
  });

  // Navigation State
  const [activeTab, setActiveTab] = useState<string>('Dashboard');
  const [selectedSku, setSelectedSku] = useState<string>('KWY-A100');

  // Unified State with localstorage hydration
  const [productBoms, setProductBoms] = useState<Record<string, BomItem[]>>(() => {
    const saved = localStorage.getItem('erp_boms');
    return saved ? JSON.parse(saved) : initialBoms;
  });

  const [settings, setSettings] = useState<BusinessSettings>(() => {
    const saved = localStorage.getItem('erp_settings');
    return saved ? JSON.parse(saved) : initialSettings;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('erp_products');
    return saved ? JSON.parse(saved) : initialProducts;
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const saved = localStorage.getItem('erp_invoices');
    return saved ? JSON.parse(saved) : initialInvoices;
  });

  const [staff, setStaff] = useState<StaffMember[]>(() => {
    const saved = localStorage.getItem('erp_staff');
    return saved ? JSON.parse(saved) : initialStaff;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('erp_transactions');
    return saved ? JSON.parse(saved) : initialTransactions;
  });

  const [monthlyAggregates, setMonthlyAggregates] = useState<MonthlyAggregate[]>(initialMonthlyAggregates);

  // Settings edit state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editCompany, setEditCompany] = useState(settings.companyName);
  const [editAddress, setEditAddress] = useState(settings.address);
  const [editEmail, setEditEmail] = useState(settings.email);
  const [editPhone, setEditPhone] = useState(settings.phone);
  const [editVat, setEditVat] = useState(settings.vatRate);

  // Persist State
  useEffect(() => {
    localStorage.setItem('erp_roles', JSON.stringify(roles));
  }, [roles]);

  useEffect(() => {
    localStorage.setItem('erp_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('erp_current_user', JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('erp_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('erp_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('erp_invoices', JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem('erp_staff', JSON.stringify(staff));
  }, [staff]);

  useEffect(() => {
    localStorage.setItem('erp_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('erp_boms', JSON.stringify(productBoms));
  }, [productBoms]);

  // Derived user permission structure
  const userRole = roles.find(r => r.id === currentUser.roleId) || roles[0];
  const hasPermission = (perm: string) => userRole.permissions.includes(perm);

  // Navigation reactive tab-safety guard
  useEffect(() => {
    const checkPermissionForTab = (tab: string) => {
      switch (tab) {
        case 'Inventory':
        case 'BOM': return hasPermission('inventory:view');
        case 'Invoicing': return hasPermission('invoicing:view');
        case 'Finance': return hasPermission('finance:view');
        case 'Staff': return hasPermission('staff:view');
        default: return true;
      }
    };
    if (!checkPermissionForTab(activeTab)) {
      setActiveTab('Dashboard');
    }
  }, [currentUser, activeTab, roles]);

  // Actions API
  const handleAddProduct = (newProduct: Omit<Product, 'id'>) => {
    const id = `prod-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    setProducts(prev => [...prev, { ...newProduct, id }]);
  };

  const handleUpdateProduct = (updated: Product) => {
    setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
  };

  const handleDeleteProduct = (id: string) => {
    if (confirm('Are you certain you wish to discontinue and archive this product SKU?')) {
      setProducts(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleAssembleProduct = (sku: string, assembleQty: number): boolean => {
    const boms = productBoms[sku] || [];
    if (boms.length === 0) {
      alert(`Error: No active Bill of Materials exists for assembly product SKU: ${sku}`);
      return false;
    }

    // Recursively collect all flat component requirements
    const gatherRequirements = (items: BomItem[], multiplier: number, list: Record<string, number> = {}) => {
      items.forEach(item => {
        const totalNeeded = item.quantity * multiplier;
        list[item.sku] = (list[item.sku] || 0) + totalNeeded;
        if (item.subBom && item.subBom.length > 0) {
          gatherRequirements(item.subBom, totalNeeded, list);
        }
      });
      return list;
    };

    const requirements = gatherRequirements(boms, assembleQty);

    // Validate if any component is missing or insufficient in standard catalogue
    const shortages: string[] = [];
    const updatedProducts = [...products];

    Object.entries(requirements).forEach(([compSku, needed]) => {
      const compProd = updatedProducts.find(p => p.sku === compSku);
      const onHand = compProd ? compProd.quantity : 0;
      if (onHand < needed) {
        shortages.push(`${compSku} (Need ${needed} units, on-hand: ${onHand})`);
      }
    });

    if (shortages.length > 0) {
      alert(`Feasibility Check Blocked: Insufficient inventory components to assemble ${assembleQty} units of ${sku}.\n\nShortfalls detected:\n` + shortages.join('\n'));
      return false;
    }

    // Perfect atomic updates: deduct raw materials and add finished assembly quantity.
    Object.entries(requirements).forEach(([compSku, needed]) => {
      const index = updatedProducts.findIndex(p => p.sku === compSku);
      if (index !== -1) {
        updatedProducts[index] = {
          ...updatedProducts[index],
          quantity: Math.max(0, updatedProducts[index].quantity - needed)
        };
      }
    });

    // Add finished assembly item stock
    const finishedIndex = updatedProducts.findIndex(p => p.sku === sku);
    if (finishedIndex !== -1) {
      updatedProducts[finishedIndex] = {
        ...updatedProducts[finishedIndex],
        quantity: updatedProducts[finishedIndex].quantity + assembleQty
      };
    } else {
      alert(`Error: The assembly finished SKU ${sku} is missing from active stock database.`);
      return false;
    }

    // Save changes atomically
    setProducts(updatedProducts);

    // Dynamic ledger entry for standard cost capitalization
    const totalMaterialsCost = Object.entries(requirements).reduce((sum, [compSku, needed]) => {
      const p = products.find(prod => prod.sku === compSku);
      return sum + (p ? p.costPrice * needed : 0);
    }, 0);

    const txId = `tx-mfg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const newTx: Transaction = {
      id: txId,
      date: new Date().toISOString().split('T')[0],
      type: 'Debit',
      category: 'Cost of Goods Sold (COGS)',
      description: `Mfg Assembly: Constructed ${assembleQty}x ${sku} (consumed ${Object.keys(requirements).length} distinct components)`,
      amount: totalMaterialsCost
    };
    setTransactions(prev => [newTx, ...prev]);

    return true;
  };

  const handleAddInvoice = (newInvoice: Omit<Invoice, 'id'>) => {
    const id = `inv-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    setInvoices(prev => [...prev, { ...newInvoice, id }]);
  };

  const handleUpdateInvoiceStatus = (id: string, nextStatus: InvoiceStatus) => {
    setInvoices(prev => prev.map(invoice => {
      if (invoice.id !== id) return invoice;

      const previousStatus = invoice.status;
      
      // Reactive Trigger: when status goes to PAID, simulate stock dispatch & book ledger general credit!
      if (nextStatus === 'Paid' && previousStatus !== 'Paid') {
        // 1. Ledger credit posting
        const txId = `tx-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        const newTx: Transaction = {
          id: txId,
          date: new Date().toISOString().split('T')[0],
          type: 'Credit',
          category: 'Sales Revenue',
          description: `Automatic credit from settled invoice ${invoice.invoiceNumber}: ${invoice.customerName}`,
          amount: invoice.total
        };
        setTransactions(txs => [...txs, newTx]);

        // 2. Dispatch stock from warehouse inventory
        setProducts(prods => prods.map(p => {
          const lineItem = invoice.items.find(item => item.productId === p.id);
          if (lineItem) {
            return {
              ...p,
              quantity: Math.max(0, p.quantity - lineItem.quantity)
            };
          }
          return p;
        }));
      }

      return { ...invoice, status: nextStatus };
    }));
  };

  const handleDeleteInvoice = (id: string) => {
    if (confirm('Are you certain you wish to purge and delete this customer invoice reference?')) {
      setInvoices(prev => prev.filter(i => i.id !== id));
    }
  };

  const handleAddStaff = (newMember: Omit<StaffMember, 'id'>) => {
    const id = `em-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    setStaff(prev => [...prev, { ...newMember, id }]);
  };

  const handleUpdateStaffStatus = (id: string, status: StaffMember['status']) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, status } : s));
  };

  const handleDeleteStaff = (id: string) => {
    if (confirm('Are you certain you wish to offboard and void this personnel contract roster card?')) {
      setStaff(prev => prev.filter(s => s.id !== id));
    }
  };

  const handleAddTransaction = (newTx: Omit<Transaction, 'id' | 'date'>) => {
    const id = `tx-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const date = new Date().toISOString().split('T')[0];
    setTransactions(prev => [...prev, { ...newTx, id, date }]);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSettings({
      companyName: editCompany,
      address: editAddress,
      email: editEmail,
      phone: editPhone,
      vatRate: editVat,
      currency: "£"
    });
    setIsSettingsOpen(false);
  };

  // RBAC switch handlers
  const handleAddRole = (newRole: Role) => {
    setRoles(prev => [...prev, newRole]);
  };

  const handleDeleteRole = (id: string) => {
    const role = roles.find(r => r.id === id);
    if (!role) return;
    if (role.isPredefined) {
      alert('Action Denied: Pre-defined system profiles are write-protected and cannot be purged.');
      return;
    }
    if (confirm(`Are you certain you wish to purge the custom role "${role.name}"? Users assigned to compile this role will be safely moved to Sales Rep.`)) {
      setRoles(prev => prev.filter(r => r.id !== id));
      setUsers(prev => prev.map(u => u.roleId === id ? { ...u, roleId: 'sales' } : u));
      if (currentUser.roleId === id) {
        setCurrentUser(curr => ({ ...curr, roleId: 'sales' }));
      }
    }
  };

  const handleChangeCurrentUser = (userId: string) => {
    const match = users.find(u => u.id === userId);
    if (match) {
      setCurrentUser(match);
    }
  };

  const handleUpdateUserRole = (userId: string, targetRoleId: string) => {
    setUsers(uList => uList.map(u => u.id === userId ? { ...u, roleId: targetRoleId } : u));
    if (currentUser.id === userId) {
      setCurrentUser(curr => ({ ...curr, roleId: targetRoleId }));
    }
  };

  // Configure Sidebar options filtered dynamically
  const sidebarTabs = [
    { name: 'Dashboard', icon: LayoutDashboard, key: 'Dashboard', permission: '' },
    { name: 'Inventory & SKUs', icon: Boxes, key: 'Inventory', permission: 'inventory:view' },
    { name: 'Bill of Materials (BOM)', icon: GitFork, key: 'BOM', permission: 'inventory:view' },
    { name: 'Invoice Manager', icon: FileText, key: 'Invoicing', permission: 'invoicing:view' },
    { name: 'Finance Ledger', icon: Coins, key: 'Finance', permission: 'finance:view' },
    { name: 'Custom Reports', icon: BarChart3, key: 'Reports', permission: '' },
    { name: 'Human Resources', icon: Users, key: 'Staff', permission: 'staff:view' },
    { name: 'Access Control', icon: Shield, key: 'AccessControl', permission: '' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex animate-fade-in" id="erp-master-shell">
      
      {/* Structural left sidebar navigation */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 select-none print:hidden border-r border-slate-805" id="erp-sidebar">
        <div>
          {/* Brand header details */}
          <div className="p-6 border-b border-slate-800 flex items-center gap-3">
            <div className="h-9 w-9 bg-indigo-650 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-extrabold text-sm tracking-tight border border-indigo-500/30">K</div>
            <div>
              <h1 className="font-sans font-extrabold text-sm text-white tracking-tight leading-none uppercase">Apex ERP Core</h1>
              <span className="text-[9px] text-indigo-400 font-mono mt-1 w-full block">LEDGER PROTOCOL v1.5</span>
            </div>
          </div>

          {/* Quick core metrics */}
          <div className="px-6 py-4 bg-slate-950/40 border-b border-slate-800/60 font-mono text-[9px] text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>STAFF SIZE:</span>
              <span className="text-slate-205 text-white">{112 + staff.filter(s=>s.status==='Active').length - 8} FTE</span>
            </div>
            <div className="flex justify-between">
              <span>ACTIVE USER:</span>
              <span className="text-indigo-400 uppercase font-semibold">{currentUser.name.split(' ')[0]}</span>
            </div>
            <div className="flex justify-between">
              <span>SECURITY LEVEL:</span>
              <span className="text-emerald-450 text-emerald-405 font-bold uppercase">{userRole.name}</span>
            </div>
          </div>

          {/* Links deck */}
          <nav className="p-4 space-y-1">
            {sidebarTabs.map((tab) => {
              const tabKey = tab.key;
              const isActive = activeTab === tabKey;
              const Icon = tab.icon;

              // Hide tab if user doesn't have permission!
              if (tab.permission && !hasPermission(tab.permission)) {
                return null;
              }

              return (
                <button
                  key={tabKey}
                  onClick={() => setActiveTab(tabKey)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-sans font-semibold tracking-wide transition duration-150 ${
                    isActive 
                      ? 'bg-indigo-600 text-white font-bold shadow-sm' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    {tab.name}
                  </div>
                  {tabKey === 'AccessControl' && (
                    <span className="bg-indigo-55 bg-indigo-500/10 text-indigo-300 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full border border-indigo-400/25">
                      RBAC
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Configurations foot controllers */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-sans font-semibold text-slate-300 hover:bg-slate-800 transition"
          >
            <Sliders className="h-4 w-4 shrink-0" />
            Company Settings
          </button>
          
          <div className="p-3 bg-slate-950/50 rounded-xl text-[10px] leading-relaxed text-slate-500 font-sans">
            Apex Enterprise Base Systems.<br/>
            VAT Rate: <span className="font-mono text-slate-300 font-bold">{settings.vatRate}%</span>
          </div>
        </div>
      </aside>

      {/* Main viewport canvas */}
      <main className="flex-1 flex flex-col min-w-0" id="erp-main-canvas">
        
        {/* Core header top bar */}
        <header className="h-16 bg-white border-b border-slate-150 p-6 flex justify-between items-center select-none shrink-0 print:hidden" id="erp-top-nav">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-sans font-extrabold text-slate-700">{settings.companyName}</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] font-mono text-slate-455 font-semibold">ROLE SIMULATOR • {currentUser.name.toUpperCase()} ({userRole.name.toUpperCase()})</span>
          </div>
        </header>

        {/* Content view ports */}
        <div className="flex-1 p-6 md:p-8 overflow-y-auto" id="erp-viewports">
          {activeTab === 'Dashboard' && (
            <DashboardView 
              products={products}
              invoices={invoices}
              staff={staff}
              transactions={transactions}
              monthlyAggregates={monthlyAggregates}
              settings={settings}
              onNavigate={(tab) => setActiveTab(tab)}
              currentRole={userRole}
            />
          )}

          {activeTab === 'Inventory' && (
            <InventoryView 
              products={products}
              productBoms={productBoms}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              settings={settings}
              currentRole={userRole}
              onNavigateToTab={(tab, sku) => {
                setActiveTab(tab);
                if (sku) setSelectedSku(sku);
              }}
              onAssembleProduct={handleAssembleProduct}
            />
          )}

          {activeTab === 'BOM' && (
            <BomManager 
              products={products}
              productBoms={productBoms}
              onUpdateBoms={setProductBoms}
              onAddProduct={handleAddProduct}
              settings={settings}
              currentRole={userRole}
              selectedSku={selectedSku}
              onSelectSku={setSelectedSku}
              onAssembleProduct={handleAssembleProduct}
            />
          )}

          {activeTab === 'Invoicing' && (
            <InvoicingView 
              invoices={invoices}
              products={products}
              onAddInvoice={handleAddInvoice}
              onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
              onDeleteInvoice={handleDeleteInvoice}
              settings={settings}
              currentRole={userRole}
            />
          )}

          {activeTab === 'Finance' && (
            <FinanceView 
              products={products}
              invoices={invoices}
              staff={staff}
              transactions={transactions}
              monthlyAggregates={monthlyAggregates}
              settings={settings}
              onAddTransaction={handleAddTransaction}
              currentRole={userRole}
            />
          )}

          {activeTab === 'Reports' && (
            <ReportsView 
              products={products}
              invoices={invoices}
              staff={staff}
              transactions={transactions}
              productBoms={productBoms}
              settings={settings}
              currentRole={userRole}
            />
          )}

          {activeTab === 'Staff' && (
            <StaffView 
              staff={staff}
              onAddStaff={handleAddStaff}
              onUpdateStaffStatus={handleUpdateStaffStatus}
              onDeleteStaff={handleDeleteStaff}
              settings={settings}
              currentRole={userRole}
            />
          )}

          {activeTab === 'AccessControl' && (
            <AccessControlView 
              roles={roles}
              onAddRole={handleAddRole}
              onDeleteRole={handleDeleteRole}
              users={users}
              currentUser={currentUser}
              onChangeCurrentUser={handleChangeCurrentUser}
              onUpdateUserRole={handleUpdateUserRole}
            />
          )}
        </div>
      </main>

      {/* METADATA SYSTEM COMPANY SETTINGS DRAWER MODAL */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setIsSettingsOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-sans font-bold text-slate-800 tracking-tight border-b pb-3 mb-4">Edit Company Setup Profiles</h3>
            <form onSubmit={handleSaveSettings} className="space-y-4 font-sans text-xs">
              <div className="space-y-1">
                <label className="text-slate-500 font-semibold font-sans">Corporate Trading Legal Name</label>
                <input 
                  type="text" 
                  required
                  value={editCompany}
                  onChange={e => setEditCompany(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-semibold font-sans">HQ Office Postal Address</label>
                <textarea 
                  rows={2}
                  required
                  value={editAddress}
                  onChange={e => setEditAddress(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-semibold font-sans">Primary Corporate Email</label>
                <input 
                  type="email" 
                  required
                  value={editEmail}
                  onChange={e => setEditEmail(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-slate-500 font-semibold font-sans">HQ Contact Hotline</label>
                  <input 
                    type="text" 
                    required
                    value={editPhone}
                    onChange={e => setEditPhone(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-semibold font-sans">VAT Corporate Rate (%)</label>
                  <input 
                    type="number" 
                    required
                    min={0}
                    value={editVat}
                    onChange={e => setEditVat(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border rounded-lg font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button 
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-500 hover:bg-slate-50"
                >
                  Cancel Edit
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold"
                >
                  Save Config Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
