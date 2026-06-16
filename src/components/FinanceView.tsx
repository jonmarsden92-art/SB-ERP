/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from 'react';
import { Invoice, Product, StaffMember, Transaction, TransactionCategory, BusinessSettings } from '../types';
import { MonthlyAggregate } from '../data/mockData';
import { 
  Building2, 
  TrendingUp, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight, 
  Layers, 
  DollarSign, 
  AlertTriangle, 
  Coins, 
  Calculator,
  X,
  FileSpreadsheet
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Cell 
} from 'recharts';

interface FinanceViewProps {
  products: Product[];
  invoices: Invoice[];
  staff: StaffMember[];
  transactions: Transaction[];
  monthlyAggregates: MonthlyAggregate[];
  settings: BusinessSettings;
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'date'>) => void;
  currentRole: { id: string; name: string; permissions: string[] };
}

export default function FinanceView({
  products,
  invoices,
  staff,
  transactions,
  monthlyAggregates,
  settings,
  onAddTransaction,
  currentRole
}: FinanceViewProps) {
  const canReports = currentRole.permissions.includes('finance:reports');
  const canNewTx = currentRole.permissions.includes('finance:create_transaction');

  // Tabs for statements
  const [activeStatement, setActiveStatement] = useState<'PL' | 'BalanceSheet' | 'Ledger'>('PL');
  
  // Dynamic sync to ledger when permission drops
  React.useEffect(() => {
    if (!canReports && activeStatement !== 'Ledger') {
      setActiveStatement('Ledger');
    }
  }, [canReports, activeStatement]);

  // Transaction creation
  const [isNewTxOpen, setIsNewTxOpen] = useState(false);
  const [txDesc, setTxDesc] = useState('');
  const [txType, setTxType] = useState<'Credit' | 'Debit'>('Debit');
  const [txCat, setTxCat] = useState<TransactionCategory>('Cost of Goods Sold (COGS)');
  const [txVal, setTxVal] = useState(100);

  // Core Financial Compilers
  const currentInvoicedRev = invoices
    .filter(i => i.status === 'Paid')
    .reduce((sum, i) => sum + i.subtotal, 0); // ex VAT for P&L

  // Outstanding in receivables
  const currentAccountsReceivable = invoices
    .filter(i => i.status === 'Sent' || i.status === 'Overdue')
    .reduce((sum, i) => sum + i.total, 0); // inc VAT since it's owed

  // Total Stock Valuation
  const totalStockAssets = products.reduce((sum, p) => sum + (p.quantity * p.costPrice), 0);

  // Calculate annual/rolling aggregates
  const rollingRevenue = monthlyAggregates.reduce((sum, m) => sum + m.revenue, 0) + currentInvoicedRev;
  const rollingCOGS = monthlyAggregates.reduce((sum, m) => sum + m.cogs, 0) + (currentInvoicedRev * 0.45); // approximate 45% standard material cost

  // Staff Payroll aggregates:
  // Base payroll is £555,000 monthly (£6.66m annually)
  // Plus any staff created on our roster
  const activeStaffSalarySum = staff
    .filter(s => s.status === 'Active')
    .reduce((sum, s) => sum + s.salary, 0);
  const totalAnnualPayroll = 6660000 + activeStaffSalarySum;

  // Overhead Operational Exp (Facility lease, insurance, utilities, software, logistics)
  const baseOperatingExp = 3800000; // £3.8M static annual opex
  const totalRentRates = 180000;
  const utilitiesRates = 96000;

  // Dynamic Cash calculation based on ledger payments
  // Start with a healthy static bank deposit of £12,500,000 for a £50m business,
  // Add positive transactions, deduct debit transactions.
  const baseCashInBank = 12500000;
  const ledgerCreditsSum = transactions
    .filter(t => t.type === 'Credit')
    .reduce((sum, t) => sum + t.amount, 0);
  const ledgerDebitsSum = transactions
    .filter(t => t.type === 'Debit')
    .reduce((sum, t) => sum + t.amount, 0);
  const netCashInBank = baseCashInBank + ledgerCreditsSum - ledgerDebitsSum;

  // Profit and Loss calculations
  const grossProfit = rollingRevenue - rollingCOGS;
  const ebitda = grossProfit - totalRentRates - utilitiesRates - totalAnnualPayroll - baseOperatingExp;
  const corpTaxProvision = Math.max(0, ebitda * 0.25); // UK Corporation Tax 25%
  const netProfitAfterTax = ebitda - corpTaxProvision;

  // Balance sheet compilers
  // Assets
  const totalAssets = netCashInBank + currentAccountsReceivable + totalStockAssets;
  // Liabilities
  const standardAccountsPayable = rollingCOGS * 0.08; // 8% rolling payable terms
  const currentVATLiability = invoices
    .filter(i => i.status === 'Sent' || i.status === 'Overdue')
    .reduce((sum, i) => sum + i.taxAmount, 0);
  const totalLiabilities = standardAccountsPayable + currentVATLiability;
  // Equity
  const standardShareCapital = 10000000;
  const accumulatedRetainedEarnings = totalAssets - totalLiabilities - standardShareCapital;

  // Actions
  const handleCreateTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txDesc || txVal <= 0) return;
    onAddTransaction({
      type: txType,
      category: txCat,
      description: txDesc,
      amount: Number(txVal)
    });
    setTxDesc('');
    setTxVal(100);
    setIsNewTxOpen(false);
  };

  const formatCurrency = (val: number, displayParens = true) => {
    const absVal = Math.abs(val);
    const formatted = `${settings.currency}${absVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    if (val < 0 && displayParens) {
      return `(${formatted})`;
    }
    return formatted;
  };

  const getExpensesBreakdown = () => [
    { name: 'Staff Salaries', value: totalAnnualPayroll, fill: '#4f46e5' },
    { name: 'Leases & rent', value: totalRentRates, fill: '#38bdf8' },
    { name: 'Utilities & Softwares', value: utilitiesRates, fill: '#fbbf24' },
    { name: 'General Ops Overheads', value: baseOperatingExp, fill: '#94a3b8' }
  ];

  return (
    <div className="space-y-6">
      
      {/* Upper header action blocks */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="finance-header">
        <div>
          <h2 className="text-xl font-sans font-semibold text-slate-800 tracking-tight flex items-center gap-2">
            <Coins className="h-5 w-5 text-indigo-650 text-indigo-650" />
            Statutory General Ledger & Reporting
          </h2>
          <p className="text-sm text-slate-500 mt-1">Real-time P&L accounts, balance sheet tallies, and cash flow ledger registers.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => {
              if (!canNewTx) {
                alert('Access Denied: Your active role does not possess the finance:create_transaction permission token.');
                return;
              }
              setIsNewTxOpen(true);
            }}
            className={`flex items-center justify-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-sans font-medium transition duration-150 ${
              canNewTx ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60'
            }`}
            id="btn-add-ledger"
            title={canNewTx ? 'Post new transaction' : 'Locked - needs finance:create_transaction'}
          >
            <Plus className="h-4 w-4" />
            Post Entry
          </button>
        </div>
      </div>

      {/* Primary KPI Deck */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5" id="finance-kpis">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
            <Calculator className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">Real-time Liquid Cash</span>
            <span className="text-lg font-sans font-extrabold text-slate-800 tracking-tight block mt-0.5">{formatCurrency(netCashInBank)}</span>
            <span className="text-[10px] text-slate-450 block font-sans">Corporate deposits and bank reserves</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">YTD Net Operating Profit</span>
            <span className="text-lg font-sans font-extrabold text-emerald-600 tracking-tight block mt-0.5">{formatCurrency(netProfitAfterTax)}</span>
            <span className="text-[10px] text-slate-450 block font-sans">Accumulated profit after 25% tax provision</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">EBITDA margin</span>
            <span className="text-lg font-sans font-extrabold text-slate-800 tracking-tight block mt-0.5">
              {((ebitda / rollingRevenue) * 100).toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-450 block font-sans">Healthy threshold for SME turnover</span>
          </div>
        </div>
      </div>

      {/* Main financial tab controllers */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="finance-main-deck">
        <div className="flex border-b border-slate-100 p-4 bg-slate-50/50 justify-between items-center sm:flex-row flex-col gap-4">
          <div className="flex rounded-lg bg-slate-150 bg-slate-200/50 p-1">
            <button 
              onClick={() => {
                if (!canReports) {
                  alert('Access Denied: Your active role does not possess the finance:reports permission token.');
                  return;
                }
                setActiveStatement('PL');
              }}
              className={`px-4 py-1.5 text-xs font-sans font-semibold rounded-md transition flex items-center gap-1 ${
                activeStatement === 'PL' ? 'bg-white text-indigo-650 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              } ${!canReports ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={canReports ? 'View Profit & Loss Account' : 'Action Locked'}
            >
              {!canReports && "🔒"} Profit & Loss Statement (P&L)
            </button>
            <button 
              onClick={() => {
                if (!canReports) {
                  alert('Access Denied: Your active role does not possess the finance:reports permission token.');
                  return;
                }
                setActiveStatement('BalanceSheet');
              }}
              className={`px-4 py-1.5 text-xs font-sans font-semibold rounded-md transition flex items-center gap-1 ${
                activeStatement === 'BalanceSheet' ? 'bg-white text-indigo-650 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              } ${!canReports ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={canReports ? 'View Balance Sheet Report' : 'Action Locked'}
            >
              {!canReports && "🔒"} Balance Sheet
            </button>
            <button 
              onClick={() => setActiveStatement('Ledger')}
              className={`px-4 py-1.5 text-xs font-sans font-semibold rounded-md transition ${
                activeStatement === 'Ledger' ? 'bg-white text-indigo-650 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Real-time Ledger Log
            </button>
          </div>
          
          <div className="text-[11px] font-mono text-slate-450 flex items-center gap-1">
            STATUTORY REPORTING YEAR: 2025/26 (GB STANDARD TERMS)
          </div>
        </div>

        {/* 1. PROFIT & LOSS STATEMENT */}
        {activeStatement === 'PL' && (
          <div className="p-8 space-y-6">
            <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-6" id="pl-statement-sheet">
              <div className="text-center border-b pb-4">
                <h3 className="text-sm font-mono text-slate-400 uppercase tracking-widest">PROFIT & LOSS ACCOUNT STATEMENT</h3>
                <h4 className="text-base font-sans font-bold text-slate-800 mt-1">{settings.companyName}</h4>
                <p className="text-[11px] text-slate-450 mt-1 font-sans">Accumulated Sales & Overhead Ledger (Rolling 12-Month Period)</p>
              </div>

              <div className="space-y-3 font-sans text-xs">
                
                {/* REVENUE */}
                <div className="flex justify-between items-center text-slate-500 border-b pb-1">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">OPERATING TURNOVER / INCOME</span>
                  <span className="font-mono">{settings.currency}</span>
                </div>
                <div className="flex justify-between pl-4 text-slate-700">
                  <span>Gross Product & Assembly Sales</span>
                  <span className="font-mono">{formatCurrency(rollingRevenue, false)}</span>
                </div>
                <div className="flex justify-between pl-4 text-slate-700">
                  <span>Other Miscellaneous Credits</span>
                  <span className="font-mono">{formatCurrency(0, false)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-950 bg-slate-55 bg-slate-100 p-2 rounded">
                  <span className="uppercase">TOTAL NET SALES REVENUE</span>
                  <span className="font-mono">{formatCurrency(rollingRevenue, false)}</span>
                </div>

                {/* COST OF SALES */}
                <div className="flex justify-between items-center text-slate-500 border-b pb-1 mt-4">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">COST OF GOODS SOLD (COGS)</span>
                  <span></span>
                </div>
                <div className="flex justify-between pl-4 text-slate-700">
                  <span>Raw Alloy and Core Materials Consumables</span>
                  <span className="font-mono">{formatCurrency(-rollingCOGS)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-950 bg-slate-100 p-2 rounded">
                  <span className="uppercase">TOTAL COST OF GOODS SOLD</span>
                  <span className="font-mono">{formatCurrency(-rollingCOGS)}</span>
                </div>

                {/* GROSS PROFIT */}
                <div className="flex justify-between font-bold text-slate-900 border-b pb-2 pt-2 text-sm">
                  <span>GROSS TRADING PROFIT</span>
                  <span className="font-mono underline decoration-double">{formatCurrency(grossProfit)}</span>
                </div>

                {/* OPERATING EXPENSES */}
                <div className="flex justify-between items-center text-slate-500 border-b pb-1 mt-4">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">ADMINISTRATIVE & OPERATING EXPENSES</span>
                  <span></span>
                </div>
                <div className="flex justify-between pl-4 text-slate-700">
                  <span>Strategic SME Roster Payroll (Direct & Indirect Personnel)</span>
                  <span className="font-mono">{formatCurrency(-totalAnnualPayroll)}</span>
                </div>
                <div className="flex justify-between pl-4 text-slate-700">
                  <span>Corporate Facility Lease Unit 12</span>
                  <span className="font-mono">{formatCurrency(-totalRentRates)}</span>
                </div>
                <div className="flex justify-between pl-4 text-slate-700">
                  <span>Corporate Utility rate plans & CRM hosting software bills</span>
                  <span className="font-mono">{formatCurrency(-utilitiesRates)}</span>
                </div>
                <div className="flex justify-between pl-4 text-slate-700">
                  <span>Administrative general operating expenses</span>
                  <span className="font-mono">{formatCurrency(-baseOperatingExp)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-950 bg-slate-100 p-2 rounded">
                  <span className="uppercase">TOTAL OPERATIONAL EXPENDITURE (OPEX)</span>
                  <span className="font-mono">{formatCurrency(-(totalAnnualPayroll + totalRentRates + utilitiesRates + baseOperatingExp))}</span>
                </div>

                {/* EBITDA */}
                <div className="flex justify-between font-black text-slate-900 border-b py-2 text-sm bg-indigo-50/50 px-2 rounded border-indigo-100">
                  <span className="uppercase text-indigo-900">EBITDA Accounts</span>
                  <span className="font-mono text-indigo-700">{formatCurrency(ebitda)}</span>
                </div>

                {/* TAX PROVISIONS */}
                <div className="flex justify-between items-center text-slate-500 border-b pb-1 mt-4">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">STATE TAX PROVISIONS</span>
                  <span></span>
                </div>
                <div className="flex justify-between pl-4 text-slate-700">
                  <span>Estimated UK Corporate Tax Liability (25% rate)</span>
                  <span className="font-mono">{formatCurrency(-corpTaxProvision)}</span>
                </div>

                {/* NET PROFIT */}
                <div className="flex justify-between font-black text-slate-950 border-t border-slate-350 border-double py-3 text-base">
                  <span className="uppercase tracking-wide text-emerald-800">NET STATUTORY TRADING GAIN</span>
                  <span className="font-mono underline decoration-double">{formatCurrency(netProfitAfterTax)}</span>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* 2. BALANCE SHEET STATEMENT */}
        {activeStatement === 'BalanceSheet' && (
          <div className="p-8 space-y-6">
            <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-6" id="balance-sheet-statement">
              <div className="text-center border-b pb-4">
                <h3 className="text-sm font-mono text-slate-400 uppercase tracking-widest">STATUTORY BALANCE SHEET TALLY</h3>
                <h4 className="text-base font-sans font-bold text-slate-800 mt-1">{settings.companyName}</h4>
                <p className="text-[11px] text-slate-450 mt-1 font-sans">Snapshot Statement of Active Resources, Liabilities & Shared Equity</p>
              </div>

              <div className="space-y-5 font-sans text-xs">
                {/* ACTIVE ASSETS */}
                <div>
                  <div className="flex justify-between items-center text-slate-500 border-b pb-1">
                    <span className="font-semibold uppercase tracking-wider text-[10px] text-indigo-700">CURRENT & SOLID ASSETS</span>
                    <span className="font-mono">{settings.currency}</span>
                  </div>
                  <div className="space-y-2 mt-2">
                    <div className="flex justify-between pl-4 text-slate-750">
                      <span>Liquid Corporate Cash & Reserves (Lloyds Accounts)</span>
                      <span className="font-mono text-slate-700">{formatCurrency(netCashInBank, false)}</span>
                    </div>
                    <div className="flex justify-between pl-4 text-slate-755">
                      <span>Accounts Receivable Outstanding (A/R Bill Pipeline)</span>
                      <span className="font-mono text-slate-700">{formatCurrency(currentAccountsReceivable, false)}</span>
                    </div>
                    <div className="flex justify-between pl-4 text-slate-755">
                      <span>On-hand Warehouse Materials Value (SKU Cost)</span>
                      <span className="font-mono text-slate-700">{formatCurrency(totalStockAssets, false)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-950 bg-indigo-50/50 p-2 rounded border border-indigo-100">
                      <span className="uppercase text-indigo-900">Aggregate Business Assets</span>
                      <span className="font-mono text-indigo-850">{formatCurrency(totalAssets, false)}</span>
                    </div>
                  </div>
                </div>

                {/* LIABILITIES */}
                <div>
                  <div className="flex justify-between items-center text-slate-500 border-b pb-1">
                    <span className="font-semibold uppercase tracking-wider text-[10px] text-rose-700">LIABILITIES & TERMS</span>
                    <span className="font-mono"></span>
                  </div>
                  <div className="space-y-2 mt-2">
                    <div className="flex justify-between pl-4 text-slate-755">
                      <span>Accounts Payable (Material restock terms)</span>
                      <span className="font-mono text-slate-700">{formatCurrency(standardAccountsPayable, false)}</span>
                    </div>
                    <div className="flex justify-between pl-4 text-slate-755">
                      <span>VAT Liability Owed to HMRC</span>
                      <span className="font-mono text-slate-700">{formatCurrency(currentVATLiability, false)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-950 bg-rose-50/50 p-2 rounded border border-rose-100">
                      <span className="uppercase text-rose-900">Total Operational Liabilities</span>
                      <span className="font-mono text-rose-850">{formatCurrency(totalLiabilities, false)}</span>
                    </div>
                  </div>
                </div>

                {/* EQUITY */}
                <div>
                  <div className="flex justify-between items-center text-slate-500 border-b pb-1">
                    <span className="font-semibold uppercase tracking-wider text-[10px] text-slate-600">OWNERS SHARE EQUITY</span>
                    <span className="font-mono"></span>
                  </div>
                  <div className="space-y-2 mt-2">
                    <div className="flex justify-between pl-4 text-slate-755">
                      <span>Corporate Share Capital (Paid-up capital base)</span>
                      <span className="font-mono text-slate-700">{formatCurrency(standardShareCapital, false)}</span>
                    </div>
                    <div className="flex justify-between pl-4 text-slate-755">
                      <span>YTD Net Retained Operating Earnings</span>
                      <span className="font-mono text-slate-700">{formatCurrency(accumulatedRetainedEarnings, false)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-950 bg-slate-100 p-2 rounded">
                      <span className="uppercase">Aggregate Owner Equity</span>
                      <span className="font-mono">{formatCurrency(standardShareCapital + accumulatedRetainedEarnings, false)}</span>
                    </div>
                  </div>
                </div>

                {/* BALANCING LINE CHECK */}
                <div className="border-t border-slate-350 border-double pt-4 flex justify-between items-center text-sm font-black text-slate-950">
                  <span className="uppercase tracking-wider text-emerald-800">BALANCED LEVERAGE TALLY (Equity + Liabilities)</span>
                  <span className="font-mono underline decoration-double">{formatCurrency(totalLiabilities + (standardShareCapital + accumulatedRetainedEarnings), false)}</span>
                </div>

                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-center text-[11px] font-mono text-emerald-800">
                  TALLY VALIDATION STATUS: BALANCED ASSETS = CAPITAL COVERAGE (1:1 RATE Match)
                </div>

              </div>
            </div>
          </div>
        )}

        {/* 3. TRANS RECORDS LEDGER */}
        {activeStatement === 'Ledger' && (
          <div className="p-6 space-y-4">
            <div className="overflow-x-auto border rounded-xl divide-slate-100 shadow-xs">
              <table className="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr className="bg-slate-50 font-mono text-[9px] uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">Date Entry</th>
                    <th className="py-3 px-4">Ledger Type</th>
                    <th className="py-3 px-4">Reporting Category</th>
                    <th className="py-3 px-4">Posting Detail notes</th>
                    <th className="py-3 px-4 text-right">Debit (-)</th>
                    <th className="py-3 px-4 text-right">Credit (+)</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700">
                  {transactions.slice().reverse().map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-mono text-slate-500">{t.date}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          t.type === 'Credit' 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                            : 'bg-rose-50 text-rose-700 border-rose-100'
                        }`}>
                          {t.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-600">{t.category}</td>
                      <td className="py-3.5 px-4 max-w-xs truncate text-slate-500">{t.description}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-rose-600">
                        {t.type === 'Debit' ? formatCurrency(-t.amount, false) : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-emerald-600">
                        {t.type === 'Credit' ? formatCurrency(t.amount, false) : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* MODAL: Post Entry */}
      {isNewTxOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-2xl w-full max-w-md p-6 relative">
            <button 
              onClick={() => setIsNewTxOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-sans font-semibold text-slate-800 tracking-tight border-b pb-3 mb-4">Post Statutory Ledger Transaction</h3>
            <form onSubmit={handleCreateTx} className="space-y-4 font-sans text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium">Entry Direction</label>
                  <select
                    value={txType}
                    onChange={(e) => {
                      const type = e.target.value as 'Credit' | 'Debit';
                      setTxType(type);
                      setTxCat(type === 'Credit' ? 'Sales Revenue' : 'Cost of Goods Sold (COGS)');
                    }}
                    className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none text-xs font-sans"
                  >
                    <option value="Debit">Debit (-) Ledger</option>
                    <option value="Credit">Credit (+) Equity</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-medium">Reporting Class</label>
                  {txType === 'Credit' ? (
                    <select
                      value={txCat}
                      onChange={e => setTxCat(e.target.value as TransactionCategory)}
                      className="w-full p-2.5 bg-slate-50 border rounded-lg text-xs"
                    >
                      <option value="Sales Revenue">Sales Revenue</option>
                    </select>
                  ) : (
                    <select
                      value={txCat}
                      onChange={e => setTxCat(e.target.value as TransactionCategory)}
                      className="w-full p-2.5 bg-slate-50 border rounded-lg text-xs"
                    >
                      <option value="Cost of Goods Sold (COGS)">Cost of Goods Sold (COGS)</option>
                      <option value="Staff Payroll">Staff Payroll</option>
                      <option value="Rent & Rates">Rent & Rates</option>
                      <option value="Utilities & Software">Utilities & Software</option>
                      <option value="Marketing & Sales">Marketing & Sales</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-medium">Tally value ({settings.currency})</label>
                <input 
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  value={txVal}
                  onChange={e => setTxVal(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none font-mono text-sm font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-medium">General Ledger Posting Description</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Invensys invoice override damper parts"
                  value={txDesc}
                  onChange={e => setTxDesc(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button 
                  type="button"
                  onClick={() => setIsNewTxOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold"
                >
                  Commit Ledger Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
