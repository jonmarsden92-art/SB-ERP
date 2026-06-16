/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Product, Invoice, StaffMember, Transaction } from '../types';
import { MonthlyAggregate } from '../data/mockData';
import { ALL_DASHBOARD_WIDGETS, Role, DashboardWidgetConfig } from '../data/rolesData';
import { 
  Boxes, 
  FileCheck, 
  AlertTriangle, 
  TrendingUp, 
  Users, 
  ArrowUpRight, 
  ArrowDownRight,
  ShieldCheck,
  Building2,
  FileText,
  BadgeAlert,
  ChevronRight,
  Sliders,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  RefreshCw,
  ShoppingBag,
  Info
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';

interface DashboardViewProps {
  products: Product[];
  invoices: Invoice[];
  staff: StaffMember[];
  transactions: Transaction[];
  monthlyAggregates: MonthlyAggregate[];
  settings: { currency: string };
  onNavigate: (tab: string) => void;
  currentRole: Role;
}

export default function DashboardView({
  products,
  invoices,
  staff,
  transactions,
  monthlyAggregates,
  settings,
  onNavigate,
  currentRole
}: DashboardViewProps) {
  const [chartViewMode, setChartViewMode] = useState<'Daily' | 'Weekly' | 'Monthly'>('Monthly');
  const [isCustomizing, setIsCustomizing] = useState(false);

  // Widget layout state keyed by active role identity so custom arrangements save separately!
  const storageKey = `erp_dashboard_widgets_${currentRole.id}`;
  const [activeWidgets, setActiveWidgets] = useState<string[]>([]);

  // Hydrate widgets with fallback suggestions specific to the role
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      setActiveWidgets(JSON.parse(saved));
    } else {
      // Suggest widgets aligned with this role's profile, else default to all
      const suggested = ALL_DASHBOARD_WIDGETS
        .filter(w => w.rolesRecommended.includes(currentRole.id))
        .map(w => w.id);
      
      setActiveWidgets(suggested.length > 0 ? suggested : ALL_DASHBOARD_WIDGETS.map(w => w.id));
    }
  }, [storageKey, currentRole.id]);

  // Persist customized widgets
  const saveWidgetsLayout = (layout: string[]) => {
    setActiveWidgets(layout);
    localStorage.setItem(storageKey, JSON.stringify(layout));
  };

  // Reorder commands
  const moveWidget = (direction: 'up' | 'down', index: number) => {
    const updated = [...activeWidgets];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= updated.length) return;
    
    // Swap elements
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    saveWidgetsLayout(updated);
  };

  const removeWidget = (id: string) => {
    const filtered = activeWidgets.filter(w => w !== id);
    saveWidgetsLayout(filtered);
  };

  const addWidget = (id: string) => {
    if (activeWidgets.includes(id)) return;
    saveWidgetsLayout([...activeWidgets, id]);
  };

  const resetToRecommended = () => {
    const suggested = ALL_DASHBOARD_WIDGETS
      .filter(w => w.rolesRecommended.includes(currentRole.id) || currentRole.id === 'admin')
      .map(w => w.id);
    saveWidgetsLayout(suggested.length > 0 ? suggested : ALL_DASHBOARD_WIDGETS.map(w => w.id));
  };

  const loadAllWidgets = () => {
    saveWidgetsLayout(ALL_DASHBOARD_WIDGETS.map(w => w.id));
  };

  // Calculations
  const activeStaffCount = 112 + staff.filter(s => s.status === 'Active').length - 8; 
  
  // High-fidelity Financial Calculations
  const paidInvoicesVal = invoices
    .filter(i => i.status === 'Paid')
    .reduce((sum, i) => sum + i.total, 0);

  const outstandingInvoicesVal = invoices
    .filter(i => i.status === 'Sent' || i.status === 'Overdue')
    .reduce((sum, i) => sum + i.total, 0);

  const overdueInvoicesVal = invoices
    .filter(i => i.status === 'Overdue')
    .reduce((sum, i) => sum + i.total, 0);

  // Annual Revenue = standard rolling 12m aggregate + newly paid
  const twelveMonthBaseRev = monthlyAggregates.reduce((sum, m) => sum + m.revenue, 0);
  const totalRevenue = twelveMonthBaseRev + paidInvoicesVal;

  const criticalItems = products.filter(p => p.quantity <= p.reorderPoint);

  // Profit/Loss chart vectors
  const chartData = monthlyAggregates.map(item => ({
    name: item.month,
    Revenue: item.revenue + (item.month === 'Jun' ? paidInvoicesVal : 0),
    Expenses: item.cogs + item.payroll + item.overhead,
    Profit: item.netProfit
  }));

  // Sales Dispatch Velocity (Units dispatched reactive to invoices)
  const salesVelocityData = products.map((p, idx) => {
    const totalQty = invoices
      .filter(i => i.status !== 'Draft' && i.status !== 'Cancelled')
      .reduce((sum, inv) => {
        const item = inv.items.find(it => it.productId === p.id);
        return sum + (item ? item.quantity : 0);
      }, 0);

    return {
      name: p.name.split(' ').slice(0, 3).join(' '),
      sku: p.sku,
      Units: totalQty || (idx * 12 + 5), // dynamic data else logical default
      color: idx % 3 === 0 ? '#4f46e5' : idx % 3 === 1 ? '#38bdf8' : '#fbbf24'
    };
  }).sort((a,b) => b.Units - a.Units);

  const formatCurrency = (val: number) => {
    if (val >= 1000000) {
      return `${settings.currency}${(val / 1000000).toFixed(2)}m`;
    }
    return `${settings.currency}${val.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  const pendingOrOverdueInvoices = invoices.filter(i => i.status !== 'Paid');

  // Helper check for widget recommendations
  const isRecommendedForCurrentRole = (widget: DashboardWidgetConfig) => {
    return widget.rolesRecommended.includes(currentRole.id);
  };

  return (
    <div className="space-y-6">
      
      {/* Upper Header Operations Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs bento-card-hover" id="dashboard-header">
        <div>
          <h2 className="text-xl font-sans font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Building2 className="h-5 w-5 text-indigo-600" />
            Global Operations Hub
          </h2>
          <p className="text-sm text-slate-500 mt-1">Real-time performance metrics for high-growth SME turnover controls and statutory payroll systems.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Customize Layout Activation Button */}
          <button
            onClick={() => setIsCustomizing(!isCustomizing)}
            className={`flex items-center gap-1.5 px-4 py-2 border rounded-xl text-xs font-sans font-bold transition duration-200 ${
              isCustomizing 
                ? 'bg-slate-900 border-slate-900 text-white' 
                : 'bg-white hover:bg-slate-50 border-slate-205 text-slate-700'
            }`}
          >
            <Sliders className="h-4 w-4" />
            {isCustomizing ? 'Hide Customizer Workspace' : 'Configure Widgets Workspace'}
          </button>

          <div className="flex items-center gap-2 bg-emerald-50 px-3.5 py-1.5 rounded-full text-emerald-700 text-xs font-mono font-semibold border border-emerald-200">
            <ShieldCheck className="h-4 w-4 text-emerald-600 animate-pulse" />
            LEDGER SECURED • {currentRole.name.toUpperCase()}
          </div>
        </div>
      </div>

      {/* EXPANDABLE WORKSPACE WIDGETS MANAGER PANEL */}
      {isCustomizing && (
        <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-6 animate-fade-in" id="bento-customizer-workspace">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4 gap-4">
            <div>
              <h3 className="text-sm font-sans font-extrabold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                Customize Dashboard Layout Panel
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Toggle active modules, rearrange display rankings, or synch recommendations for your role.</p>
            </div>
            <div className="flex gap-2 text-xs font-semibold">
              <button
                onClick={resetToRecommended}
                className="px-3.5 py-1.5 bg-indigo-650 hover:bg-indigo-600 text-white rounded-lg flex items-center gap-1.5 transition"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Synchronize Current {currentRole.name} View
              </button>
              <button
                onClick={loadAllWidgets}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-lg transition text-slate-350"
              >
                Display All Available
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            
            {/* Active configured widgets section (Rankings order) */}
            <div className="md:col-span-6 space-y-3.5">
              <h4 className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold">Active Grid Widgets Layout ({activeWidgets.length})</h4>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {activeWidgets.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-6 text-center">Dashboard is empty. Reorganize below!</p>
                ) : (
                  activeWidgets.map((wId, idx) => {
                    const widget = ALL_DASHBOARD_WIDGETS.find(dw => dw.id === wId);
                    if (!widget) return null;
                    const isRec = isRecommendedForCurrentRole(widget);

                    return (
                      <div key={wId} className="p-3 bg-slate-950/60 border border-slate-800 rounded-2xl flex items-center justify-between gap-3 group">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-mono font-bold text-slate-600 bg-slate-900 border border-slate-800/60 h-6 w-6 rounded-lg flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <div>
                            <h5 className="text-[11px] font-bold text-white flex items-center gap-1.5 leading-snug">
                              {widget.title}
                              {isRec && (
                                <span className="bg-emerald-500/10 text-emerald-450 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full border border-emerald-500/20">
                                  SUGGESTED
                                </span>
                              )}
                            </h5>
                            <p className="text-[9px] text-slate-450 block font-normal leading-normal">{widget.description}</p>
                          </div>
                        </div>

                        {/* Order Arranger Tools */}
                        <div className="flex items-center gap-1 select-none">
                          <button
                            type="button"
                            onClick={() => moveWidget('up', idx)}
                            disabled={idx === 0}
                            className="p-1 text-slate-500 hover:text-white disabled:opacity-20 hover:bg-slate-900 rounded transition"
                            title="Move Item Up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveWidget('down', idx)}
                            disabled={idx === activeWidgets.length - 1}
                            className="p-1 text-slate-500 hover:text-white disabled:opacity-20 hover:bg-slate-900 rounded transition"
                            title="Move Item Down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeWidget(wId)}
                            className="p-1 text-slate-500 hover:text-rose-450 hover:bg-rose-950/30 rounded transition ml-1"
                            title="Remove Widget"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Inactive suggested catalog widgets list */}
            <div className="md:col-span-6 space-y-3.5">
              <h4 className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold">Unused Additional Widgets Catalog</h4>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {ALL_DASHBOARD_WIDGETS.filter(w => !activeWidgets.includes(w.id)).length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-6 text-center">All available widgets are active on your current board.</p>
                ) : (
                  ALL_DASHBOARD_WIDGETS
                    .filter(w => !activeWidgets.includes(w.id))
                    .map(widget => {
                      const isRec = isRecommendedForCurrentRole(widget);

                      return (
                        <div key={widget.id} className="p-3 bg-slate-950/20 hover:bg-slate-950/40 border border-slate-800/40 rounded-2xl flex items-center justify-between gap-3 group transition">
                          <div>
                            <h5 className="text-[11px] font-bold text-slate-350 flex items-center gap-1.5 leading-snug">
                              {widget.title}
                              {isRec && (
                                <span className="bg-indigo-500/10 text-indigo-400 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full border border-indigo-500/20">
                                  ⭐ SUITED FOR YOUR ROLE
                                </span>
                              )}
                            </h5>
                            <p className="text-[9px] text-slate-500 block font-normal mt-0.5 leading-normal">{widget.description}</p>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => addWidget(widget.id)}
                            className="flex items-center gap-1 text-[10px] font-sans font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1.5 rounded-xl transition shrink-0 uppercase tracking-wide"
                          >
                            <Plus className="h-3 w-3" /> Insert
                          </button>
                        </div>
                      );
                    })
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MAIN DYNAMIC BENTO GRID AREA */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5" id="dashboard-bento-grid">
        
        {activeWidgets.length === 0 ? (
          <div className="md:col-span-12 py-16 bg-white border rounded-2xl text-center text-slate-400 font-sans space-y-2" id="empty-grid-notice">
            <Info className="h-8 w-8 text-indigo-500 mx-auto" />
            <h4 className="font-bold text-slate-800">Your Operational Canvas is Empty</h4>
            <p className="text-xs">Click "Configure Widgets Workspace" at the top right to restore dynamic boards or arrange modules.</p>
            <button 
              onClick={resetToRecommended}
              className="mt-2.5 px-4 py-1.5 bg-indigo-605 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl"
            >
              Reset to Recommended Layout
            </button>
          </div>
        ) : (
          activeWidgets.map(wId => {
            switch (wId) {
              
              // 1. Profitability Summary Chart
              case 'financial_chart':
                return (
                  <div key={wId} className="md:col-span-8 bg-white rounded-2xl border border-slate-150 shadow-xs p-6 flex flex-col justify-between bento-card-hover" id="bento-financial-chart">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Profitability & Rolling Revenue</span>
                        <p className="text-3xl font-sans font-extrabold text-slate-900 tracking-tight">
                          {formatCurrency(totalRevenue)}
                          <span className="text-emerald-500 text-xs font-semibold font-mono ml-2.5 inline-flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                            <ArrowUpRight className="h-3 w-3" /> +12.4% vs prev qtr
                          </span>
                        </p>
                      </div>
                      
                      <div className="flex bg-slate-100 p-1 rounded-xl">
                        {(['Daily', 'Weekly', 'Monthly'] as const).map((view) => (
                          <button
                            key={view}
                            onClick={() => setChartViewMode(view)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                              chartViewMode === view
                                ? 'bg-white text-slate-900 shadow-xs font-bold'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {view}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="h-72 w-full mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.18}/>
                              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0}/>
                            </linearGradient>
                            <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.12}/>
                              <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                          <YAxis 
                            stroke="#94a3b8" 
                            fontSize={10} 
                            tickLine={false} 
                            axisLine={false}
                            tickFormatter={(val) => `£${(val / 1000000).toFixed(1)}m`}
                          />
                          <Tooltip 
                            formatter={(value: any) => [`${settings.currency}${value.toLocaleString()}`, '']}
                            contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #f1f5f9', fontSize: '11px', fontFamily: 'sans-serif' }}
                          />
                          <Area type="monotone" dataKey="Revenue" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                          <Area type="monotone" dataKey="Expenses" stroke="#64748b" strokeWidth={1.5} fillOpacity={1} fill="url(#colorExp)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                    
                    <div className="font-mono text-[10px] text-slate-400 mt-4 flex justify-between border-t border-slate-100 pt-3">
                      <span>Operating Currency: GBP (&pound;)</span>
                      <span className="text-indigo-600 font-semibold flex items-center gap-1 cursor-pointer">
                        <ShieldCheck className="h-3 w-3" /> Synchronized P&L Ledger State
                      </span>
                    </div>
                  </div>
                );

              // 2. Accounts Receivable & Cash flow cards
              case 'net_cash_flow':
                return (
                  <div key={wId} className="md:col-span-4 bg-indigo-600 rounded-2xl p-6 text-white flex flex-col justify-between bento-card-hover shadow-sm" id="bento-net-cash-flow">
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-indigo-200 text-xs font-bold uppercase tracking-widest mb-1.5 font-mono">Net Accounts Receivable</p>
                          <h3 className="text-3xl font-bold tracking-tight font-sans">
                            {settings.currency}{outstandingInvoicesVal.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                          </h3>
                        </div>
                        <div className="p-2 bg-white/10 rounded-xl">
                          <FileCheck className="h-5 w-5 text-indigo-100" />
                        </div>
                      </div>

                      <div className="mt-4 bg-white/10 p-3.5 rounded-xl border border-white/10">
                        <span className="text-[10px] uppercase font-mono text-indigo-200 block">Outstanding Arrears</span>
                        <p className="text-sm font-semibold mt-1 flex items-center gap-1.5">
                          <AlertTriangle className="h-4 w-4 text-amber-300" />
                          {settings.currency}{overdueInvoicesVal.toLocaleString()} Overdue in Arrears
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-indigo-100 border-t border-indigo-500/30 pt-4 mt-6">
                      <span className="bg-white/20 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium">Overdue limit healthy</span>
                      <span className="font-mono text-[10px]">Updated moments ago</span>
                    </div>
                  </div>
                );

              // 3. Inventory Low Stock Warners
              case 'low_stock_alerts':
                return (
                  <div key={wId} className="md:col-span-4 bg-white rounded-2xl border border-slate-150 p-5 flex items-center gap-4 bento-card-hover shadow-xs hover:border-slate-350 transition duration-150" id="bento-inventory-alert">
                    <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
                      <Boxes className="h-6 w-6 text-orange-600 animate-pulse" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-bold text-slate-800 leading-none mb-1 flex items-center gap-2">
                        {criticalItems.length} Low Stock Alerts
                        <span className="h-2 w-2 rounded-full bg-orange-500"></span>
                      </h4>
                      <p className="text-xs text-slate-500 font-sans">
                        {criticalItems.length > 0 
                          ? `Reassign stock for SKU ${criticalItems[0].sku}` 
                          : 'All engineering materials optimal'}
                      </p>
                    </div>
                  </div>
                );

              // 4. Pending customer invoices listing
              case 'pending_invoices':
                return (
                  <div key={wId} className="md:col-span-6 bg-white rounded-2xl border border-slate-150 shadow-xs p-6 flex flex-col justify-between bento-card-hover" id="bento-pending-invoices">
                    <div>
                      <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                        <div>
                          <h3 className="text-slate-800 text-sm font-bold tracking-tight font-sans">Pending Customer Invoices</h3>
                          <p className="text-[11px] text-slate-400 mt-0.5">Real-time listing of customer invoices awaiting settlement</p>
                        </div>
                        <button 
                          onClick={() => onNavigate('Invoicing')}
                          className="text-xs text-indigo-600 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                        >
                          View All <ChevronRight className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="space-y-2.5 overflow-y-auto max-h-64 pr-1">
                        {pendingOrOverdueInvoices.length === 0 ? (
                          <p className="text-xs text-slate-400 text-center py-10 font-sans">All invoices are settled. Excellent cache velocity!</p>
                        ) : (
                          pendingOrOverdueInvoices.slice(0, 3).map((invoice) => (
                            <div key={invoice.id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/55 hover:bg-slate-50 transition">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
                                  {invoice.customerName.split(' ').map(n=>n[0]).slice(0, 2).join('')}
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-slate-800 leading-tight">{invoice.customerName}</p>
                                  <p className="text-[10px] text-slate-400 mt-0.5">
                                    {invoice.invoiceNumber} • Due {invoice.dueDate}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-bold text-slate-900 uppercase">
                                  {settings.currency}{invoice.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </p>
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-medium block mt-1 border text-right inline-block ${
                                  invoice.status === 'Overdue' 
                                    ? 'bg-rose-50 text-rose-700 border-rose-100 font-semibold' 
                                    : 'bg-amber-50 text-amber-700 border-amber-150'
                                }`}>
                                  {invoice.status.toUpperCase()}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-between text-[11px] font-sans text-slate-400">
                      <span>Outstanding count: {pendingOrOverdueInvoices.length} invoices</span>
                      <span className="font-mono text-emerald-600">Secure Vault Protection</span>
                    </div>
                  </div>
                );

              // 5. Staff Payroll Capacity Card
              case 'staff_capacity':
                return (
                  <div key={wId} className="md:col-span-4 bg-white rounded-2xl border border-slate-150 p-5 flex flex-col justify-between bento-card-hover shadow-xs">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest block font-mono">Staff headcount status</span>
                    <div className="my-4">
                      <div className="flex items-end justify-between">
                        <span className="text-3xl font-extrabold text-slate-800 font-sans tracking-tight">{activeStaffCount} FTE</span>
                        <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">Capped @ 150</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                        <div 
                          className="h-full bg-indigo-600 rounded-full" 
                          style={{ width: `${Math.min(100, (activeStaffCount / 150) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400 font-sans leading-relaxed">Utilization threshold currently evaluated at {Math.round((activeStaffCount / 150) * 100)}%</p>
                  </div>
                );

              // 6. Quick operations trigger portals
              case 'quick_actions':
                return (
                  <div key={wId} className="md:col-span-4 bg-slate-900 rounded-2xl p-5 flex flex-col justify-between text-white bento-card-hover shadow-md">
                    <div>
                      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest font-mono">Quick Action Portal</p>
                      <p className="text-[11px] text-slate-500 mt-1 leading-snug">Perform prompt transactions or transition core views</p>
                    </div>
                    
                    <div className="space-y-2 mt-4 select-none">
                      <button 
                        onClick={() => onNavigate('Invoicing')}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wide transition duration-150 cursor-pointer"
                      >
                        + New Invoice File
                      </button>
                      <button 
                        onClick={() => onNavigate('Inventory')}
                        className="w-full py-2 bg-slate-800 hover:bg-slate-750 border border-slate-705 text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wide transition duration-150 cursor-pointer"
                      >
                        Restock SKU ledger
                      </button>
                    </div>
                  </div>
                );

              // 7. Sales & Dispatch Velocity performance indicator (New Custom Widget)
              case 'sales_performance':
                return (
                  <div key={wId} className="md:col-span-6 bg-white rounded-2xl border border-slate-150 shadow-xs p-5 flex flex-col justify-between bento-card-hover" id="bento-sales-velocity">
                    <div>
                      <h3 className="text-sm font-sans font-extrabold text-slate-800 flex items-center gap-1.5">
                        <ShoppingBag className="h-4.5 w-4.5 text-indigo-600" />
                        Sales Performance & Velocity
                      </h3>
                      <p className="text-[11px] text-slate-450 text-slate-400 mt-1 leading-normal">Aggregate items quantities dispatched reactively across settled/sent ledger sheets.</p>
                    </div>

                    <div className="h-44 w-full mt-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={salesVelocityData.slice(0, 4)} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="sku" stroke="#94a3b8" fontSize={9} tickLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={9} axisLine={false} tickLine={false} />
                          <Tooltip 
                            formatter={(value: any, name: any, props: any) => [`${value} units dispatched`, props.payload.name]}
                            contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #f1f5f9', fontSize: '10px' }}
                          />
                          <Bar dataKey="Units" radius={[5, 5, 0, 0]} maxBarSize={30}>
                            {salesVelocityData.slice(0, 4).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="pt-2 border-t border-slate-100 mt-3 flex justify-between text-[10px] font-mono text-slate-400">
                      <span>Highest flow: {salesVelocityData[0]?.sku || 'None'}</span>
                      <span className="text-emerald-600">Dispensation live</span>
                    </div>
                  </div>
                );

              default:
                return null;
            }
          })
        )}

      </div>
    </div>
  );
}
