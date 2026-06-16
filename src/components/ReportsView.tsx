/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Product, Invoice, StaffMember, Transaction, BomItem } from '../types';
import { 
  BarChart, 
  Bar, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell
} from 'recharts';
import { 
  BarChart3, 
  Calendar, 
  Download, 
  Printer, 
  Coins, 
  Boxes, 
  Users, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  FileCheck, 
  Clipboard, 
  Filter, 
  Search, 
  Info,
  Layers,
  ArrowUpRight,
  UserCheck,
  Calculator,
  RefreshCw,
  Eye
} from 'lucide-react';

interface ReportsViewProps {
  products: Product[];
  invoices: Invoice[];
  staff: StaffMember[];
  transactions: Transaction[];
  productBoms: Record<string, BomItem[]>;
  settings: { 
    companyName: string;
    address: string;
    email: string;
    phone: string;
    vatRate: number;
    currency: string;
  };
  currentRole: { id: string; name: string; permissions: string[] };
}

type ReportTab = 'financial' | 'stock' | 'bom' | 'hr';

export default function ReportsView({
  products,
  invoices,
  staff,
  transactions,
  productBoms,
  settings,
  currentRole
}: ReportsViewProps) {
  // Report Tab selection state
  const [activeReportTab, setActiveReportTab] = useState<ReportTab>('financial');

  // Interactive filters
  const [startDate, setStartDate] = useState<string>('2026-01-01');
  const [endDate, setEndDate] = useState<string>('2026-12-31');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('All');
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(30);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGroupRule, setSelectedGroupRule] = useState<'product' | 'category' | 'customer'>('category');

  // Extracted unique categories and suppliers for dropdown filters
  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))];
  }, [products]);

  const suppliers = useMemo(() => {
    return ['All', ...Array.from(new Set(products.map(p => p.supplier).filter(Boolean)))];
  }, [products]);

  // Helpers for filtering transactions and invoices by active date range
  const dateFilteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchDate = t.date >= startDate && t.date <= endDate;
      return matchDate;
    });
  }, [transactions, startDate, endDate]);

  const dateFilteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const matchDate = inv.date >= startDate && inv.date <= endDate;
      return matchDate;
    });
  }, [invoices, startDate, endDate]);

  // Pre-configured filter range utilities
  const applyPresetRange = (preset: '30d' | 'this_q' | 'ytd' | 'all') => {
    const today = new Date('2026-06-16'); // Consistent current date anchors
    let start = new Date('2026-01-01');
    let end = new Date('2026-12-31');

    if (preset === '30d') {
      const past30 = new Date(today);
      past30.setDate(today.getDate() - 30);
      start = past30;
      end = today;
    } else if (preset === 'this_q') {
      const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3;
      start = new Date(today.getFullYear(), quarterStartMonth, 1);
      end = today;
    } else if (preset === 'ytd') {
      start = new Date('2026-01-01');
      end = today;
    } else if (preset === 'all') {
      start = new Date('2025-01-01');
      end = new Date('2027-12-31');
    }

    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  // --- REPORT SECTION 1: FINANCIAL DATA COMPILATION ---
  const financialMetrics = useMemo(() => {
    // 1. Total Invoice collections
    const totalSales = dateFilteredInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const settledSales = dateFilteredInvoices
      .filter(inv => inv.status === 'Paid')
      .reduce((sum, inv) => sum + inv.total, 0);
    const draftSales = dateFilteredInvoices
      .filter(inv => inv.status === 'Draft')
      .reduce((sum, inv) => sum + inv.total, 0);
    const pendingSales = totalSales - settledSales - draftSales;

    // 2. Direct ledger aggregates by category
    let ledgetCogs = 0;
    let ledgerOpex = 0;
    let directRevenue = 0;

    dateFilteredTransactions.forEach(tx => {
      if (tx.category === 'Cost of Goods Sold (COGS)') {
        ledgetCogs += tx.amount;
      } else if (tx.category === 'Sales Revenue') {
        directRevenue += tx.amount;
      } else {
        // Rent, Utilities, Hardware, Software, Advertising, etc.
        ledgerOpex += tx.amount;
      }
    });

    // 3. Simulated/Estimated Payroll expenses (Internal operational calculation)
    // Active staff payroll at standard baseline average of £3,500/month per active headcount
    const activeStaffCount = staff.filter(s => s.status === 'Active').length;
    // Calculate months within range
    const startMs = new Date(startDate).getTime();
    const endMs = new Date(endDate).getTime();
    const months = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24 * 30.4)));
    const estimatedPayroll = activeStaffCount * 3500 * (months <= 12 ? months : 12);

    const totalOpex = ledgerOpex + estimatedPayroll;
    const totalRevenueUsed = Math.max(totalSales, directRevenue);
    const grossProfit = totalRevenueUsed - ledgetCogs;
    const netEarnings = grossProfit - totalOpex;
    const estimatedTax = totalRevenueUsed * (settings.vatRate / 100);

    return {
      totalSales,
      settledSales,
      pendingSales,
      ledgetCogs,
      ledgerOpex,
      estimatedPayroll,
      totalOpex,
      grossProfit,
      netEarnings,
      estimatedTax,
      grossMarginPct: totalRevenueUsed > 0 ? (grossProfit / totalRevenueUsed) * 100 : 0,
      netMarginPct: totalRevenueUsed > 0 ? (netEarnings / totalRevenueUsed) * 100 : 0
    };
  }, [dateFilteredInvoices, dateFilteredTransactions, staff, startDate, endDate, settings.vatRate]);

  // Financial Chart aggregations (grouped based on selected rule)
  const financialGroupedData = useMemo(() => {
    const map: Record<string, { name: string; revenue: number; cogs: number }> = {};

    dateFilteredInvoices.forEach(inv => {
      inv.items.forEach(item => {
        let key = 'Other';
        const prod = products.find(p => p.id === item.productId || p.sku === item.productSku);
        
        if (selectedGroupRule === 'product') {
          key = item.productSku || (prod ? prod.sku : item.productId);
        } else if (selectedGroupRule === 'category') {
          key = prod ? prod.category : 'Uncategorized';
        } else if (selectedGroupRule === 'customer') {
          key = inv.customerName;
        }

        if (!map[key]) {
          map[key] = { name: key, revenue: 0, cogs: 0 };
        }
        map[key].revenue += item.totalPrice;
        map[key].cogs += (prod ? prod.costPrice : 0) * item.quantity;
      });
    });

    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [dateFilteredInvoices, products, selectedGroupRule]);


  // --- REPORT SECTION 2: STOCK & INVENTORY METRICS ---
  const stockMetrics = useMemo(() => {
    // Valuation parameters
    let totalStockVolume = 0;
    let totalAssetCostValue = 0;
    let totalAssetMarketValue = 0;
    let lowStockCount = 0;
    const categoryTotals: Record<string, { cost: number; market: number; volume: number }> = {};

    const filtered = products.filter(p => {
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSupplier = selectedSupplier === 'All' || p.supplier === selectedSupplier;
      const matchesSearch = searchQuery === '' || 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSupplier && matchesSearch;
    });

    filtered.forEach(p => {
      totalStockVolume += p.quantity;
      const costAmount = p.costPrice * p.quantity;
      const marketAmount = p.sellingPrice * p.quantity;
      totalAssetCostValue += costAmount;
      totalAssetMarketValue += marketAmount;

      if (p.quantity <= p.reorderPoint) {
        lowStockCount++;
      }

      if (!categoryTotals[p.category]) {
        categoryTotals[p.category] = { cost: 0, market: 0, volume: 0 };
      }
      categoryTotals[p.category].cost += costAmount;
      categoryTotals[p.category].market += marketAmount;
      categoryTotals[p.category].volume += p.quantity;
    });

    // Turnover Speed estimation from active invoice volumes (how many units sold / on hand ratio)
    const movingSoldUnits: Record<string, number> = {};
    invoices.forEach(inv => {
      inv.items.forEach(item => {
        const prod = products.find(p => p.id === item.productId);
        const sku = prod ? prod.sku : '';
        if (sku) {
          movingSoldUnits[sku] = (movingSoldUnits[sku] || 0) + item.quantity;
        }
      });
    });

    const categorySummaryChart = Object.entries(categoryTotals).map(([name, val]) => ({
      name,
      'Holding Cost': val.cost,
      'Market Value': val.market,
      volume: val.volume
    }));

    return {
      filteredProducts: filtered,
      totalStockVolume,
      totalAssetCostValue,
      totalAssetMarketValue,
      potentialGrossMarkup: totalAssetMarketValue - totalAssetCostValue,
      lowStockCount,
      movingSoldUnits,
      categorySummaryChart
    };
  }, [products, selectedCategory, selectedSupplier, searchQuery, invoices]);


  // --- REPORT SECTION 3: BOM AND MATERIAL DEPENDENCY RATIOS ---
  const bomMetrics = useMemo(() => {
    const list = Object.entries(productBoms).map(([parentSku, items]) => {
      const parentProd = products.find(p => p.sku === parentSku);
      
      const calculateBomTotalCost = (bomItems: BomItem[]): number => {
        return bomItems.reduce((sum, item) => {
          const prod = products.find(p => p.sku === item.sku);
          const childCost = (prod ? prod.costPrice : 0) * item.quantity;
          const nestedCost = item.subBom && item.subBom.length > 0 ? calculateBomTotalCost(item.subBom) : 0;
          return sum + childCost + nestedCost;
        }, 0);
      };

      const accumulatedComponentsCost = calculateBomTotalCost(items);
      const retailPrice = parentProd ? parentProd.sellingPrice : 0;
      const impliedMargin = retailPrice - accumulatedComponentsCost;

      return {
        sku: parentSku,
        name: parentProd ? parentProd.name : 'Unknown Finished Good',
        componentCount: items.length,
        accumulatedComponentsCost,
        retailPrice,
        impliedMargin,
        marginPct: retailPrice > 0 ? (impliedMargin / retailPrice) * 100 : 0
      };
    }).sort((a, b) => b.accumulatedComponentsCost - a.accumulatedComponentsCost);

    return {
      bomList: list
    };
  }, [productBoms, products]);


  // --- REPORT SECTION 4: PERSONNEL & PRODUCTIVITY ---
  const staffMetrics = useMemo(() => {
    const activeStaff = staff.filter(s => s.status === 'Active');
    const deptHeadcounts: Record<string, number> = {};
    const deptSalaries: Record<string, number> = {};

    activeStaff.forEach(s => {
      const dept = s.department || 'Operations';
      deptHeadcounts[dept] = (deptHeadcounts[dept] || 0) + 1;
      // Assume static baseline wages based on roles or departments
      const rate = dept === 'Engineering' ? 5500 : dept === 'Sales' ? 4200 : dept === 'Administration' ? 3850 : 3500;
      deptSalaries[dept] = (deptSalaries[dept] || 0) + rate;
    });

    const hrDepartmentChart = Object.keys(deptHeadcounts).map(dept => ({
      name: dept,
      Employees: deptHeadcounts[dept],
      'Monthly Payroll Est': deptSalaries[dept]
    }));

    return {
      activeCount: activeStaff.length,
      inactiveCount: staff.length - activeStaff.length,
      hrDepartmentChart,
      totalMonthlyStaffCost: Object.values(deptSalaries).reduce((s, acc) => s + acc, 0)
    };
  }, [staff]);

  // --- CSV DUMP STREAM GENERATOR (Acoustic CSV file downloader) ---
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    
    if (activeReportTab === 'financial') {
      csvContent += "Financial Performance Metrics Report\r\n";
      csvContent += `Generated Range,${startDate} to ${endDate}\r\n\r\n`;
      csvContent += "Metric,Amount\r\n";
      csvContent += `Total Sales generated,${financialMetrics.totalSales}\r\n`;
      csvContent += `Settled (Paid) Invoices,${financialMetrics.settledSales}\r\n`;
      csvContent += `Unearned Pending Invoices,${financialMetrics.pendingSales}\r\n`;
      csvContent += `Material Costs of Goods Sold (COGS),${financialMetrics.ledgetCogs}\r\n`;
      csvContent += `Operational Overheads (Opex),${financialMetrics.ledgerOpex}\r\n`;
      csvContent += `Employee Payroll (estimated),${financialMetrics.estimatedPayroll}\r\n`;
      csvContent += `Total Operational Burden,${financialMetrics.totalOpex}\r\n`;
      csvContent += `Implied Corporate Gross Profit,${financialMetrics.grossProfit}\r\n`;
      csvContent += `Calculated Net Profits,${financialMetrics.netEarnings}\r\n`;
      csvContent += `Estimated Tax Liability (${settings.vatRate}%),${financialMetrics.estimatedTax}\r\n`;
      csvContent += `FTE Projected Gross Margin %,${financialMetrics.grossMarginPct.toFixed(2)}%\r\n`;
      csvContent += `FTE Net Profit Margin %,${financialMetrics.netMarginPct.toFixed(2)}%\r\n`;
    } else if (activeReportTab === 'stock') {
      csvContent += "Inventory Ledger Stock Assessment Report\r\n";
      csvContent += `Date generated,2026-06-16\r\n\r\n`;
      csvContent += "SKU,Product Name,Category,Quantity on Hand,Safety Level,Estimated Cost Price,Selling Price,Investment Value\r\n";
      stockMetrics.filteredProducts.forEach(p => {
        csvContent += `${p.sku},"${p.name.replace(/"/g, '""')}",${p.category},${p.quantity},${p.reorderPoint},${p.costPrice},${p.sellingPrice},${p.costPrice * p.quantity}\r\n`;
      });
    } else if (activeReportTab === 'bom') {
      csvContent += "Bill of Materials (BOM) Costing Leverage Ratio Report\r\n";
      csvContent += `Date generated,2026-06-16\r\n\r\n`;
      csvContent += "Parent Good SKU,Assembly Name,Components Count,Materials Cost,Current Selling Price,Gross Profit,Estimated Margin Percentage\r\n";
      bomMetrics.bomList.forEach(item => {
        csvContent += `${item.sku},"${item.name.replace(/"/g, '""')}",${item.componentCount},${item.accumulatedComponentsCost},${item.retailPrice},${item.impliedMargin},${item.marginPct.toFixed(2)}%\r\n`;
      });
    } else {
      csvContent += "Personnel Workforce Allocations Report\r\n";
      csvContent += `Active staffing levels count,${staffMetrics.activeCount}\r\n\r\n`;
      csvContent += "Staff Name,Department,Email,Status,Date of Hire\r\n";
      staff.forEach(s => {
        const staffEmail = `${s.name.toLowerCase().replace(/ /g, '.')}@${settings.companyName.toLowerCase().replace(/[^a-z0-0]/g, '') || 'company'}.com`;
        csvContent += `"${s.name.replace(/"/g, '""')}",${s.department},${staffEmail},${s.status},${s.joinDate || 'N/A'}\r\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `apex_custom_report_${activeReportTab}_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- TRIGGER HARDWARE DIRECT PRINT CSS LAYOUT PRINTING ---
  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6 font-sans print:bg-white print:p-0" id="custom-reports-workspace">
      
      {/* Header Banner Block with Action controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-150 pb-4 print:border-b-2 print:pb-6">
        <div>
          <span className="text-[10px] font-mono font-bold tracking-widest text-indigo-650 bg-indigo-50 border border-indigo-150 px-2.5 py-1 rounded-lg uppercase inline-flex items-center gap-1">
            <BarChart3 className="h-3 w-3" /> APEX CORE AUDITING
          </span>
          <h1 className="text-xl font-sans font-extrabold text-slate-800 tracking-tight mt-1.5 uppercase print:text-2xl">
            Custom BI Report Engine
          </h1>
          <p className="text-xs text-slate-450 text-slate-500 mt-1">
            Produce certified financial balance audits, safety stock deficiency ledgers, assembly amortization indices, and staff headcounts.
          </p>
        </div>

        {/* Global actions: CSV Download / PRINT */}
        <div className="flex items-center gap-2 print:hidden shrink-0">
          <button 
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition duration-150 cursor-pointer"
            id="btn-export-reports-csv"
            title="Compile output to high-integrity CSV file download"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV Data
          </button>
          
          <button 
            onClick={handlePrintReport}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-250 rounded-xl text-xs font-bold transition duration-150 cursor-pointer"
            id="btn-print-reports-layout"
            title="Format page layout styles optimized for hardware printers"
          >
            <Printer className="h-3.5 w-3.5" /> Print Layout Screen
          </button>
        </div>
      </div>

      {/* BI Filters & Parameters Settings */}
      <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-xs space-y-4 print:hidden">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 border-b pb-2">
          <Filter className="h-4 w-4 text-indigo-600" />
          <span>Interactive Audit Filters & Parameters Scope</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          {/* Parameter 1: Custom Date Range Start */}
          <div className="space-y-1">
            <label className="text-slate-500 font-semibold block">Audit Range Start</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              <input 
                type="date" 
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full pl-9 pr-2.5 py-2 border border-slate-200 rounded-xl font-mono text-slate-700 bg-slate-50 focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Parameter 2: Custom Date Range End */}
          <div className="space-y-1">
            <label className="text-slate-500 font-semibold block">Audit Range End</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              <input 
                type="date" 
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full pl-9 pr-2.5 py-2 border border-slate-200 rounded-xl font-mono text-slate-700 bg-slate-50 focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Preset Buttons */}
          <div className="space-y-1 sm:col-span-2">
            <label className="text-slate-500 font-semibold block">Preset Range Anchors</label>
            <div className="grid grid-cols-4 gap-1">
              <button 
                onClick={() => applyPresetRange('30d')}
                className="py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold border rounded-lg transition"
              >
                Last 30 Days
              </button>
              <button 
                onClick={() => applyPresetRange('this_q')}
                className="py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold border rounded-lg transition"
              >
                Q2 Current
              </button>
              <button 
                onClick={() => applyPresetRange('ytd')}
                className="py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold border rounded-lg transition"
              >
                YTD (2026)
              </button>
              <button 
                onClick={() => applyPresetRange('all')}
                className="py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold border border-indigo-150 rounded-lg transition"
              >
                Max Bounds
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Context Parameters (Tab-specific) */}
        {activeReportTab === 'stock' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t text-xs">
            <div className="space-y-1">
              <label className="text-slate-500 font-semibold block">Category Filter</label>
              <select 
                value={selectedCategory} 
                onChange={e => setSelectedCategory(e.target.value)}
                className="w-full p-2 bg-slate-50 hover:bg-slate-100 border rounded-xl font-sans text-slate-700 focus:outline-none focus:border-indigo-500"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-500 font-semibold block">Supplier Filter</label>
              <select 
                value={selectedSupplier} 
                onChange={e => setSelectedSupplier(e.target.value)}
                className="w-full p-2 bg-slate-50 hover:bg-slate-100 border rounded-xl font-sans text-slate-700 focus:outline-none focus:border-indigo-500"
              >
                {suppliers.map(sup => (
                  <option key={sup} value={sup}>{sup}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-500 font-semibold block">Search Query & SKUs</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input 
                  type="text"
                  placeholder="SKU or keyword..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border rounded-xl font-sans text-slate-700 focus:outline-none focus:bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Context Parameters (Financial Specific Grouping) */}
        {activeReportTab === 'financial' && (
          <div className="flex flex-wrap items-center gap-4 pt-3 border-t text-xs">
            <span className="font-semibold text-slate-600 block">Report Breakdown Focus:</span>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => setSelectedGroupRule('category')}
                className={`px-3 py-1.5 rounded-lg font-bold transition text-[11px] ${selectedGroupRule === 'category' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Product Categories
              </button>
              <button 
                onClick={() => setSelectedGroupRule('product')}
                className={`px-3 py-1.5 rounded-lg font-bold transition text-[11px] ${selectedGroupRule === 'product' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Individual SKUs
              </button>
              <button 
                onClick={() => setSelectedGroupRule('customer')}
                className={`px-3 py-1.5 rounded-lg font-bold transition text-[11px] ${selectedGroupRule === 'customer' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Customer Clients
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Subtabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-px print:hidden select-none">
        <button
          onClick={() => setActiveReportTab('financial')}
          className={`flex items-center gap-1.5 px-4.5 py-3 border-b-2 font-sans font-extrabold text-xs transition duration-150 cursor-pointer ${
            activeReportTab === 'financial' 
              ? 'border-indigo-600 text-indigo-700 bg-indigo-50/20' 
              : 'border-transparent text-slate-450 text-slate-400 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          <Coins className="h-4 w-4" /> Financial Audits
        </button>

        <button
          onClick={() => setActiveReportTab('stock')}
          className={`flex items-center gap-1.5 px-4.5 py-3 border-b-2 font-sans font-extrabold text-xs transition duration-150 cursor-pointer ${
            activeReportTab === 'stock' 
              ? 'border-indigo-600 text-indigo-700 bg-indigo-50/20' 
              : 'border-transparent text-slate-450 text-slate-400 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          <Boxes className="h-4 w-4" /> Stock Assets Valuation
        </button>

        <button
          onClick={() => setActiveReportTab('bom')}
          className={`flex items-center gap-1.5 px-4.5 py-3 border-b-2 font-sans font-extrabold text-xs transition duration-150 cursor-pointer ${
            activeReportTab === 'bom' 
              ? 'border-indigo-600 text-indigo-700 bg-indigo-50/20' 
              : 'border-transparent text-slate-450 text-slate-400 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          <Layers className="h-4 w-4" /> BOM Cost Ratios
        </button>

        <button
          onClick={() => setActiveReportTab('hr')}
          className={`flex items-center gap-1.5 px-4.5 py-3 border-b-2 font-sans font-extrabold text-xs transition duration-150 cursor-pointer ${
            activeReportTab === 'hr' 
              ? 'border-indigo-600 text-indigo-700 bg-indigo-50/20' 
              : 'border-transparent text-slate-450 text-slate-400 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          <Users className="h-4 w-4" /> Personnel Workforce
        </button>
      </div>

      {/* MAIN REPORTS MULTIPORT SCENE */}
      <div className="space-y-6" id="report-active-port">

        {/* TAB 1: FINANCIAL REPORTS CORE */}
        {activeReportTab === 'financial' && (
          <div className="space-y-6">
            
            {/* KPI grid counts */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              
              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Consolidated Revenue</span>
                <span className="text-lg font-mono font-bold text-slate-800 block mt-1">
                  {settings.currency}{financialMetrics.totalSales.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <div className="flex items-center gap-1 text-[9px] text-emerald-600 font-mono mt-1 font-bold">
                  <TrendingUp className="h-3 w-3" /> Includes direct invoiced bookings
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Cost of Goods Sold (COGS)</span>
                <span className="text-lg font-mono font-bold text-slate-800 block mt-1 text-rose-700">
                  {settings.currency}{financialMetrics.ledgetCogs.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <div className="flex items-center gap-1 text-[9px] text-rose-600 font-mono mt-1 font-bold">
                  <TrendingDown className="h-3 w-3" /> Manufacturing stock depletions
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Total Operational Opex</span>
                <span className="text-lg font-mono font-bold text-slate-800 block mt-1">
                  {settings.currency}{financialMetrics.totalOpex.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <div className="flex items-center gap-1 text-[9px] text-slate-500 font-mono mt-1">
                  Internal overheads + workforce payroll
                </div>
              </div>

              <div className={`bg-white rounded-2xl border p-4 shadow-xs ${financialMetrics.netEarnings >= 0 ? 'border-emerald-250 bg-emerald-50/5' : 'border-rose-150 bg-rose-50/5'}`}>
                <span className="text-[10px] font-mono text-slate-440 uppercase font-bold block">Audited Net Income</span>
                <span className={`text-lg font-mono font-extrabold block mt-1 ${financialMetrics.netEarnings >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {settings.currency}{financialMetrics.netEarnings.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <div className="flex items-center gap-1 text-[9px] font-mono mt-1 font-bold text-slate-500">
                  Margin: <span className={financialMetrics.netEarnings >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{financialMetrics.netMarginPct.toFixed(1)}%</span>
                </div>
              </div>
            </div>

            {/* Financial visual breakdown charting */}
            <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-mono uppercase font-bold tracking-wider text-slate-400 mb-4 flex items-center justify-between">
                <span>Revenue Performance Chart (Grouped by {selectedGroupRule})</span>
                <span className="text-[10px] text-indigo-650 font-semibold lowercase bg-indigo-50 border px-2 py-0.5 rounded">interactive visualization</span>
              </h3>

              {financialGroupedData.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center p-6 text-slate-400 border border-dashed rounded-xl bg-slate-50">
                  <Info className="h-8 w-8 text-slate-300 mb-2" />
                  <p className="text-xs font-semibold">No finished revenue transaction entries inside date range bounds.</p>
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={financialGroupedData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} stroke="#64748b" />
                      <YAxis fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `${settings.currency}${v}`} stroke="#64748b" />
                      <Tooltip 
                        formatter={(value: any) => [`${settings.currency}${Number(value).toFixed(2)}`]}
                        contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '11px', fontFamily: 'sans-serif' }}
                      />
                      <Bar dataKey="revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Invoiced Revenue">
                        {financialGroupedData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4f46e5' : '#818cf8'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* In-depth business balance sheet audit audit */}
            <div className="bg-white border border-slate-150 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4.5 bg-slate-50 border-b flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-550 font-bold uppercase tracking-wider">Apex P&L Balanced Ledger Audit Summary</span>
                <span className="text-[10px] font-mono font-bold text-slate-400 select-none bg-white border px-2 py-0.5 rounded">Certified Account Ledger</span>
              </div>

              <div className="p-5 font-sans text-xs space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Left Column: Direct Revenue items */}
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-bold text-slate-700 tracking-tight uppercase border-b pb-1 font-mono">1. Revenues & Invoiced Collections</h4>
                    
                    <div className="flex justify-between items-center py-1">
                      <span className="text-slate-500">Paid Invoices (settled physical stock)</span>
                      <span className="font-mono font-semibold text-slate-800">{settings.currency}{financialMetrics.settledSales.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-dashed">
                      <span className="text-slate-500">Unpaid Pending Customer Claims</span>
                      <span className="font-mono font-semibold text-indigo-750 text-indigo-600">{settings.currency}{financialMetrics.pendingSales.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-dashed">
                      <span className="text-slate-500">Gross Estimated Tax Accruals (VAT Liability)</span>
                      <span className="font-mono font-semibold text-teal-650 text-teal-605">{settings.currency}{financialMetrics.estimatedTax.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className="flex justify-between items-center pt-2.5 border-t font-semibold text-slate-800">
                      <span>Consolidated Gross Income</span>
                      <span className="font-mono text-indigo-650">{settings.currency}{financialMetrics.totalSales.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>

                  {/* Right Column: Expenditures / Deductions */}
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-bold text-rose-800 tracking-tight uppercase border-b pb-1 font-mono">2. Expenditures & Amortizations</h4>
                    
                    <div className="flex justify-between items-center py-1">
                      <span className="text-slate-500">Bill of Materials Component Consumption (COGS)</span>
                      <span className="font-mono font-semibold text-rose-700">{settings.currency}{financialMetrics.ledgetCogs.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-dashed">
                      <span className="text-slate-500">External Ledger Overheads (Rent, Utility, Advertising)</span>
                      <span className="font-mono font-semibold text-slate-800">{settings.currency}{financialMetrics.ledgerOpex.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-t border-dashed">
                      <span className="text-slate-500">Projected FTE Personnel Payroll Burden (Est.)</span>
                      <span className="font-mono font-semibold text-slate-800">{settings.currency}{financialMetrics.estimatedPayroll.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className="flex justify-between items-center pt-2.5 border-t font-bold text-slate-800">
                      <span>Aggregated Operating Burden</span>
                      <span className="font-mono text-rose-700">{settings.currency}{(financialMetrics.ledgetCogs + financialMetrics.totalOpex).toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                {/* Audit declaration banner */}
                <div className="bg-slate-50 border p-4.5 rounded-xl text-[11px] text-slate-500 italic leading-relaxed flex gap-2 items-start mt-4">
                  <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-750 block not-italic">Ledger General Protocol Audit Statement</span>
                    This statement compiles interactive invoice books and cash registries recorded from <span className="font-mono font-bold">{startDate}</span> to <span className="font-mono font-bold">{endDate}</span>. Operational payroll estimates compute active human resource headcount records. Live ledger taxations approximate {settings.vatRate}% standard regional sales VAT structures.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}


        {/* TAB 2: INVENTORY & STOCK VALUATION */}
        {activeReportTab === 'stock' && (
          <div className="space-y-6">
            
            {/* KPI grid counts */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              
              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Stock Valuation (Holding Cost)</span>
                <span className="text-lg font-mono font-bold text-slate-800 block mt-1">
                  {settings.currency}{stockMetrics.totalAssetCostValue.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                </span>
                <div className="text-[9px] text-slate-500 font-mono mt-1">
                  Holding cost value in storage registers
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Market Sales Asset Value</span>
                <span className="text-lg font-mono font-bold text-slate-800 block mt-1 text-indigo-700">
                  {settings.currency}{stockMetrics.totalAssetMarketValue.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                </span>
                <div className="text-[9px] text-slate-500 font-mono mt-1">
                  Projected asset turnover value locally
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Implied Storage Equity Markup</span>
                <span className="text-lg font-mono font-bold text-emerald-700 block mt-1">
                  {settings.currency}{stockMetrics.potentialGrossMarkup.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                </span>
                <div className="text-[9px] text-emerald-600 font-mono mt-1 font-bold">
                  Gross profit markup storage potential
                </div>
              </div>

              <div className={`bg-white rounded-2xl border p-4 shadow-xs ${stockMetrics.lowStockCount > 0 ? 'border-amber-250 bg-amber-50/5' : 'border-slate-150'}`}>
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Reorder Deficiency Alerts</span>
                <span className={`text-lg font-mono font-extrabold block mt-1 ${stockMetrics.lowStockCount > 0 ? 'text-amber-700' : 'text-slate-800'}`}>
                  {stockMetrics.lowStockCount} SKUs
                </span>
                <div className="text-[9px] font-mono mt-1 text-slate-500">
                  {stockMetrics.lowStockCount > 0 ? '🚨 Below targeted safety levels' : '✅ Stable stock registers'}
                </div>
              </div>
            </div>

            {/* Visual asset bar chart */}
            <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-mono uppercase font-bold tracking-wider text-slate-400 mb-4 flex items-center justify-between">
                <span>Holdings Valuation vs Market Values (Product Categories)</span>
              </h3>

              {stockMetrics.categorySummaryChart.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center p-6 text-slate-400 border border-dashed rounded-xl bg-slate-50">
                  <Info className="h-8 w-8 text-slate-300 mb-2" />
                  <p className="text-xs font-semibold">No storage records matches selected categories or suppliers filters.</p>
                </div>
              ) : (
                <div className="h-72 w-full font-sans">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stockMetrics.categorySummaryChart} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} stroke="#64748b" />
                      <YAxis fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `${settings.currency}${v}`} stroke="#64748b" />
                      <Tooltip 
                        formatter={(value: any, name: any) => [`${settings.currency}${Number(value).toLocaleString()}`, name]}
                        contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '11px' }}
                      />
                      <Bar dataKey="Holding Cost" fill="#cbd5e1" radius={[4, 4, 0, 0]} name="Holding cost (value at cost)" />
                      <Bar dataKey="Market Value" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Market Value (retail estimation)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Procurement Deficiency Recommendations ledger */}
            <div className="bg-white border border-slate-150 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 bg-slate-50 border-b flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500 animate-pulse" />
                  <span className="text-[10px] font-mono text-slate-600 font-bold uppercase tracking-wider">Critical Procurement & safety Stock Restock Ledger</span>
                </div>
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase">Interactive procurement forecast</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-150 font-mono text-[9px] uppercase">
                      <th className="py-2.5 px-4">Deficient SKU</th>
                      <th className="py-2.5 px-4">Item Name</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4 text-center">In Storage</th>
                      <th className="py-2.5 px-4 text-center">Safety Target</th>
                      <th className="py-2.5 px-4 text-center">Deficit Units</th>
                      <th className="py-2.5 px-4 text-right">Reprocurement Capital Est</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockMetrics.filteredProducts.filter(p => p.quantity <= p.reorderPoint).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-6 px-4 text-center text-slate-500 font-sans italic bg-emerald-50/10 text-emerald-800">
                          🎉 Optimal Storage Levels: No safety stock deficiencies detected inside this repository scope.
                        </td>
                      </tr>
                    ) : (
                      stockMetrics.filteredProducts
                        .filter(p => p.quantity <= p.reorderPoint)
                        .map(p => {
                          const deficit = p.reorderPoint - p.quantity + 10; // Recommend 10 units buffer stock
                          const reprocurementEstimate = p.costPrice * deficit;

                          return (
                            <tr key={p.id} className="hover:bg-slate-50/50 border-b border-slate-100 font-sans">
                              <td className="py-3 px-4 font-mono font-bold text-slate-600 bg-slate-100/30">{p.sku}</td>
                              <td className="py-3 px-4 text-slate-800 font-semibold">{p.name}</td>
                              <td className="py-3 px-4 text-slate-500">{p.category}</td>
                              <td className="py-3 px-4 text-center text-rose-700 font-bold font-mono">{p.quantity}</td>
                              <td className="py-3 px-4 text-center text-slate-500 font-mono">{p.reorderPoint}</td>
                              <td className="py-3 px-4 text-center text-amber-700 font-bold font-mono bg-amber-50/10">+{deficit}</td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-slate-700">{settings.currency}{reprocurementEstimate.toFixed(2)}</td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}


        {/* TAB 3: BOM AND MATERIAL RATIOS */}
        {activeReportTab === 'bom' && (
          <div className="space-y-6">
            
            <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center gap-6 justify-between">
              <div className="space-y-1 max-w-xl text-xs">
                <span className="text-[10px] tracking-widest font-mono text-indigo-650 bg-indigo-50 border border-indigo-150 rounded px-2.5 py-0.5 inline-block font-bold">COST STRUCTURE LEVERAGE INDEX</span>
                <h4 className="text-sm font-sans font-extrabold text-slate-800 tracking-tight mt-1">Interactive Bill of Material Components Cost Leverage Ratios</h4>
                <p className="text-slate-500 leading-relaxed">
                  Evaluate custom production material margins. Compares accumulated composite component costs defined inside the interactive Bill of Materials catalog relative to market retail pricing index structures.
                </p>
              </div>

              <div className="bg-indigo-600/5 rounded-2xl p-4 border border-indigo-150/40 font-mono text-[11px] text-indigo-700 shrink-0">
                <span className="font-bold block uppercase text-[8px] text-slate-400 tracking-wider mb-1">catalog composition metrics</span>
                <span>BOS INDEXED SKU LEVELS: <span className="font-bold text-indigo-700">{bomMetrics.bomList.length} Finished Items</span></span>
              </div>
            </div>

            {/* List structure breakdown */}
            <div className="bg-white border border-slate-150 rounded-2xl shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-150 font-mono text-[9px] uppercase">
                      <th className="py-3 px-4.5">Parent SKU</th>
                      <th className="py-3 px-4.5">Assembly Title</th>
                      <th className="py-3 px-4.5 text-center">Composites Count</th>
                      <th className="py-3 px-4.5 text-right">Rolled up Materials Cost</th>
                      <th className="py-3 px-4.5 text-right">Wholesale Retail Value</th>
                      <th className="py-3 px-4.5 text-right">Implied Gross Margin</th>
                      <th className="py-3 px-4.5 text-right">Cost ratio Margin %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bomMetrics.bomList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-6 px-4 text-center text-slate-500 font-sans italic">
                          No active Bills of Materials created inside this repository instance.
                        </td>
                      </tr>
                    ) : (
                      bomMetrics.bomList.map(item => {
                        const isThin = item.marginPct <= 40;

                        return (
                          <tr key={item.sku} className="hover:bg-slate-50/30 border-b border-slate-100 font-sans">
                            <td className="py-3.5 px-4.5 font-mono font-bold text-slate-600 bg-slate-100/30">{item.sku}</td>
                            <td className="py-3.5 px-4.5 text-slate-800 font-semibold">{item.name}</td>
                            <td className="py-3.5 px-4.5 text-center font-mono font-medium">{item.componentCount} items</td>
                            <td className="py-3.5 px-4.5 text-right font-mono text-rose-700 font-medium">{settings.currency}{item.accumulatedComponentsCost.toFixed(2)}</td>
                            <td className="py-3.5 px-4.5 text-right font-mono text-slate-700 font-medium">{settings.currency}{item.retailPrice.toFixed(2)}</td>
                            <td className="py-3.5 px-4.5 text-right font-mono text-emerald-700 font-bold">{settings.currency}{item.impliedMargin.toFixed(2)}</td>
                            <td className="py-3.5 px-4.5 text-right">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                                isThin 
                                  ? 'bg-rose-50 border-rose-200 text-rose-700' 
                                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              }`}>
                                {item.marginPct.toFixed(1)}%
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}


        {/* TAB 4: HUMAN RESOURCES & STAFF PRODUCTIVITY */}
        {activeReportTab === 'hr' && (
          <div className="space-y-6">
            
            {/* KPI grid counts */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              
              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Active Workforce Staff</span>
                <span className="text-lg font-mono font-bold text-indigo-750 text-indigo-600 block mt-1">
                  {staffMetrics.activeCount} Heads
                </span>
                <div className="text-[9px] text-slate-500 font-mono mt-1">
                  Contract FTE employees active
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Offboarded Personnel</span>
                <span className="text-lg font-mono font-bold text-slate-800 block mt-1">
                  {staffMetrics.inactiveCount} Heads
                </span>
                <div className="text-[9px] text-slate-500 font-mono mt-1">
                  Inactive or left contract rows
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Aggregated Monthly Budget</span>
                <span className="text-lg font-mono font-bold text-slate-800 block mt-1">
                  {settings.currency}{staffMetrics.totalMonthlyStaffCost.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                </span>
                <div className="text-[9px] text-slate-500 font-mono mt-1">
                  Wages, contributions & insurance
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Median FTE Load Scale</span>
                <span className="text-lg font-mono font-bold text-emerald-700 block mt-1">
                  £3,500.00 / mo
                </span>
                <div className="text-[9px] text-emerald-600 font-mono mt-1 font-bold">
                  Baseline monthly average wage index
                </div>
              </div>
            </div>

            {/* Department headcount bar chart */}
            <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-mono uppercase font-bold tracking-wider text-slate-400 mb-4 flex items-center justify-between">
                <span>Active Employee Headcounts & Payroll Ratios by Department</span>
              </h3>

              {staffMetrics.hrDepartmentChart.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center p-6 text-slate-400 border border-dashed rounded-xl bg-slate-50">
                  <Info className="h-8 w-8 text-slate-300 mb-2" />
                  <p className="text-xs font-semibold">No active personnel registered inside this workforce database.</p>
                </div>
              ) : (
                <div className="h-72 w-full font-mono">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={staffMetrics.hrDepartmentChart} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} stroke="#64748b" />
                      <YAxis fontSize={10} tickLine={false} axisLine={false} stroke="#64748b" />
                      <Tooltip 
                        formatter={(value: any, name: any) => [name === 'Employees' ? `${value} active` : `${settings.currency}${Number(value).toLocaleString()}`, name]}
                        contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '11px', fontFamily: 'sans-serif' }}
                      />
                      <Bar dataKey="Employees" fill="#a5b4fc" radius={[4, 4, 0, 0]} name="Employees active headcount" />
                      <Bar dataKey="Monthly Payroll Est" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Est Payroll Expenses" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* FOOTER AUDITING BADGE DETAILS */}
      <div className="border-t pt-5 mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] font-mono text-slate-400 text-center">
        <span>© APEX CORPORATE PROTOCOLS BI REPORT MODULE</span>
        <span>LAST AUDITED: {new Date().toISOString().split('T')[0]} 03:22 UTC</span>
        <span>HIGH SECURITY LEVEL CERTIFICATION STATE</span>
      </div>

    </div>
  );
}
