/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Invoice, Product, InvoiceLineItem, InvoiceStatus } from '../types';
import { 
  Plus, 
  Search, 
  FileText, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  Printer, 
  Trash2, 
  X, 
  ChevronRight, 
  Eye,
  Mail,
  Send,
  Building,
  CreditCard
} from 'lucide-react';

interface InvoicingViewProps {
  invoices: Invoice[];
  products: Product[];
  onAddInvoice: (invoice: Omit<Invoice, 'id'>) => void;
  onUpdateInvoiceStatus: (id: string, status: InvoiceStatus) => void;
  onDeleteInvoice: (id: string) => void;
  settings: {
    companyName: string;
    currency: string;
    vatRate: number;
    address: string;
    email: string;
    phone: string;
  };
  currentRole: { id: string; name: string; permissions: string[] };
}

export default function InvoicingView({
  invoices,
  products,
  onAddInvoice,
  onUpdateInvoiceStatus,
  onDeleteInvoice,
  settings,
  currentRole
}: InvoicingViewProps) {
  const canCreate = currentRole.permissions.includes('invoicing:create');
  const canStatus = currentRole.permissions.includes('invoicing:status');
  const canDelete = currentRole.permissions.includes('invoicing:delete');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');
  
  // View states
  const [isCreating, setIsCreating] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // Form Fields for New Invoice
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    // 30 days default terms
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');
  
  // Live builder line items structure
  const [lineItems, setLineItems] = useState<Omit<InvoiceLineItem, 'amount'>[]>([
    { productId: '', productName: '', quantity: 1, unitPrice: 0 }
  ]);

  // Calculations for current lines in builder
  const subtotal = lineItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  const taxAmount = subtotal * (settings.vatRate / 100);
  const total = subtotal + taxAmount;

  // Filter list
  const filteredInvoices = invoices.filter(i => {
    const matchesSearch = i.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          i.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          i.customerEmail.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || i.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Actions
  const handleAddLineItem = () => {
    setLineItems([...lineItems, { productId: '', productName: '', quantity: 1, unitPrice: 0 }]);
  };

  const handleRemoveLineItem = (index: number) => {
    if (lineItems.length === 1) return;
    setLineItems(lineItems.filter((_, idx) => idx !== index));
  };

  const handleLineItemChange = (index: number, field: keyof Omit<InvoiceLineItem, 'amount'>, value: string | number) => {
    const updated = [...lineItems];
    
    if (field === 'productId') {
      const prod = products.find(p => p.id === value);
      if (prod) {
        updated[index] = {
          productId: prod.id,
          productName: prod.name,
          quantity: updated[index].quantity,
          unitPrice: prod.sellingPrice
        };
      }
    } else {
      updated[index] = {
        ...updated[index],
        [field]: value
      };
    }
    setLineItems(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerEmail || lineItems.some(i => !i.productId)) {
      alert('Please select valid catalog materials and enter customer records.');
      return;
    }

    const calculatedLineItems: InvoiceLineItem[] = lineItems.map(item => ({
      productId: item.productId,
      productName: item.productName,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      amount: Number(item.quantity) * Number(item.unitPrice)
    }));

    const nextNumberNum = invoices.reduce((max, i) => {
      const match = i.invoiceNumber.split('-')[2];
      const parsed = Number(match);
      return !isNaN(parsed) && parsed > max ? parsed : max;
    }, 0) + 1;
    const padding = (nextNumberNum).toString().padStart(3, '0');
    const invoiceNumber = `INV-${new Date().getFullYear()}-${padding}`;

    onAddInvoice({
      invoiceNumber,
      customerName,
      customerEmail,
      date: issueDate,
      dueDate,
      items: calculatedLineItems,
      subtotal,
      taxRate: settings.vatRate / 100,
      taxAmount,
      total,
      status: 'Draft',
      notes
    });

    // Reset Form
    setCustomerName('');
    setCustomerEmail('');
    setNotes('');
    setLineItems([{ productId: '', productName: '', quantity: 1, unitPrice: 0 }]);
    setIsCreating(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Header operations */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="invoicing-header">
        <div>
          <h2 className="text-xl font-sans font-semibold text-slate-800 tracking-tight flex items-center gap-2 animate-fade-in">
            <FileText className="h-5 w-5 text-indigo-650 text-indigo-650" />
            Receivable Invoices Controller
          </h2>
          <p className="text-sm text-slate-500 mt-1">Raise new legal contracts, bill major partners, and track client invoice schedules.</p>
        </div>
        <div className="flex gap-2">
          {isCreating && (
            <button 
              onClick={() => setIsCreating(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-medium transition duration-155"
            >
              Back to Invoices Ledger
            </button>
          )}
          <button 
            onClick={() => {
              if (!canCreate) {
                alert('Access Denied: Your active role does not possess the invoicing:create permission token.');
                return;
              }
              setIsCreating(true);
              setSelectedInvoice(null);
            }}
            className={`flex items-center justify-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-sans font-medium transition duration-150 ${
              canCreate ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60'
            }`}
            id="btn-raise-invoice"
            title={canCreate ? 'Maturity registration' : 'Locked - needs invoicing:create'}
          >
            <Plus className="h-4 w-4" />
            Raise Customer Invoice
          </button>
        </div>
      </div>

      {!isCreating && !selectedInvoice && (
        <>
          {/* Invoice Filter and search tools */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4" id="invoices-filter">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search by customer name, email or exact invoice reference..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-500 rounded-xl text-sm font-sans text-slate-700 font-sans"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="flex rounded-lg bg-slate-100 p-0.5" id="inv-status-toggle">
                  {(['All', 'Paid', 'Sent', 'Overdue', 'Draft'] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-1.5 text-xs font-sans font-medium rounded-md transition duration-150 ${
                        statusFilter === status 
                          ? 'bg-white text-indigo-600 shadow-sm' 
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Core Invoice List */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="invoices-ledgers-grid">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-mono text-[10px] uppercase tracking-wider">
                    <th className="py-4.5 px-6">Invoice details</th>
                    <th className="py-4.5 px-6">Customer / Client</th>
                    <th className="py-4.5 px-4">Timeline</th>
                    <th className="py-4.5 px-4 text-right">Value (ex VAT)</th>
                    <th className="py-4.5 px-4 text-right">Total (inc 20% VAT)</th>
                    <th className="py-4.5 px-6 text-center">Status & Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 text-sm font-sans">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400 text-sm font-sans">
                        No invoices registered in the active ledger records.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const getStatusBadge = (status: InvoiceStatus) => {
                        switch (status) {
                          case 'Paid':
                            return 'bg-emerald-50 text-emerald-700 border-emerald-100';
                          case 'Sent':
                            return 'bg-blue-50 text-blue-700 border-blue-100';
                          case 'Overdue':
                            return 'bg-rose-50 text-rose-700 border-rose-150 border-rose-100 animate-pulse';
                          case 'Draft':
                            return 'bg-slate-50 text-slate-600 border-slate-100';
                          default:
                            return 'bg-slate-100 text-slate-500';
                        }
                      };

                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/50 transition">
                          <td className="py-4.5 px-6 font-mono text-xs font-semibold text-slate-800">
                            <span className="text-indigo-600 block">{inv.invoiceNumber}</span>
                            <span className="text-[10px] text-slate-450 mt-1 block font-sans font-normal">{inv.items.length} dynamic ledger line{(inv.items.length > 1) ? 's' : ''}</span>
                          </td>
                          <td className="py-4.5 px-6">
                            <h4 className="font-sans font-semibold text-slate-700">{inv.customerName}</h4>
                            <p className="text-[11px] text-slate-400 font-sans mt-0.5">{inv.customerEmail}</p>
                          </td>
                          <td className="py-4.5 px-4 text-xs font-sans text-slate-500">
                            <div>Issued: {inv.date}</div>
                            <div className="text-slate-400 mt-1">Due: {inv.dueDate}</div>
                          </td>
                          <td className="py-4.5 px-4 text-right font-mono text-slate-600">
                            {settings.currency}{inv.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-4.5 px-4 text-right font-mono font-bold text-slate-850">
                            {settings.currency}{inv.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-4.5 px-6">
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                              <span className={`px-2.5 py-1 text-[10px] font-mono font-medium rounded-full border ${getStatusBadge(inv.status)}`}>
                                {inv.status.toUpperCase()}
                              </span>
                              <div className="flex gap-1.5 mt-1 sm:mt-0">
                                <button 
                                  onClick={() => setSelectedInvoice(inv)}
                                  className="p-1 px-2 bg-indigo-50 hover:bg-indigo-150 text-indigo-700 rounded text-xs transition font-sans font-medium flex items-center gap-1"
                                  title="View Invoice Sheet"
                                >
                                  <Eye className="h-3 w-3" /> View
                                </button>
                                {inv.status === 'Draft' && (
                                  <button 
                                    onClick={() => {
                                      if (!canStatus) {
                                        alert('Access Denied: Your active role does not possess the invoicing:status permission token.');
                                        return;
                                      }
                                      onUpdateInvoiceStatus(inv.id, 'Sent');
                                    }}
                                    className={`p-1 px-1.5 rounded text-xs leading-none ${
                                      canStatus ? 'bg-blue-50 text-blue-600 hover:bg-blue-100' : 'bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                                    }`}
                                    title={canStatus ? 'Issue Billing Card' : 'Action Locked'}
                                  >
                                    <Send className="h-3 w-3" />
                                  </button>
                                )}
                                {inv.status === 'Sent' && (
                                  <button 
                                    onClick={() => {
                                      if (!canStatus) {
                                        alert('Access Denied: Your active role does not possess the invoicing:status permission token.');
                                        return;
                                      }
                                      onUpdateInvoiceStatus(inv.id, 'Paid');
                                    }}
                                    className={`p-1 px-1.5 rounded text-xs font-sans flex items-center justify-center leading-none ${
                                      canStatus ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' : 'bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                                    }`}
                                    title={canStatus ? 'Confirm Paid Deposit' : 'Action Locked'}
                                  >
                                    <CheckCircle className="h-3 w-3" /> Paid
                                  </button>
                                )}
                                <button 
                                  onClick={() => {
                                    if (!canDelete) {
                                      alert('Access Denied: Your active role does not possess the invoicing:delete permission token.');
                                      return;
                                    }
                                    onDeleteInvoice(inv.id);
                                  }}
                                  className={`p-1 rounded ${
                                    canDelete ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50' : 'text-slate-300 cursor-not-allowed opacity-50'
                                  }`}
                                  title={canDelete ? 'Void Draft' : 'Action Locked'}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* RAISING / CREATING INVOICE WINDOW */}
      {isCreating && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <div className="border-b pb-4">
            <h3 className="text-lg font-sans font-semibold text-slate-800 tracking-tight">Invoice Generator & Contract Registry</h3>
            <p className="text-xs text-slate-400 mt-1">Configure line materials, compute statutory VAT aggregates, and register receivables immediately.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <h4 className="text-xs font-mono text-slate-450 uppercase tracking-widest border-b pb-1">Client Identification</h4>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-medium font-sans">Corporate Legal Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. NHS Foundation Trust"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border rounded-lg focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-medium font-sans">Primary Finance Email Address</label>
                <input 
                  type="email" 
                  required
                  placeholder="accounts@nhs-trust.co.uk"
                  value={customerEmail}
                  onChange={e => setCustomerEmail(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border rounded-lg focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-mono text-slate-450 uppercase tracking-widest border-b pb-1">Taxation & Scheduling Terms</h4>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs text-slate-500 font-medium font-sans">Billing Registry Date</label>
                  <input 
                    type="date" 
                    required
                    value={issueDate}
                    onChange={e => setIssueDate(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border rounded-lg focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-500 font-medium font-sans">Maturity Payment Date</label>
                  <input 
                    type="date" 
                    required
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border rounded-lg focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-medium font-sans">Static Company Tax Limit (VAT)</label>
                <div className="p-2.5 bg-slate-100 border rounded-lg text-xs font-mono text-slate-500">
                  {settings.vatRate}% (Corporate UK Standard)
                </div>
              </div>
            </div>
          </div>

          {/* LINE BUILDER */}
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <h4 className="text-xs font-mono text-slate-450 uppercase tracking-widest">Line Item Materials Ledger Allocation</h4>
              <button 
                type="button"
                onClick={handleAddLineItem}
                className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Insert Part Row
              </button>
            </div>

            <div className="space-y-3">
              {lineItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-3 items-end p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="col-span-12 md:col-span-5 space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Catalog SKU Materials Product</label>
                    <select
                      required
                      value={item.productId}
                      onChange={e => handleLineItemChange(idx, 'productId', e.target.value)}
                      className="w-full text-xs p-2 bg-white border rounded-lg focus:outline-none focus:border-indigo-500 font-sans"
                    >
                      <option value="">-- Choose Stock SKU Assembly --</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.sku} - {p.name} (Stock: {p.quantity})</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-4 md:col-span-2 space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Unit Price</label>
                    <input 
                      type="number"
                      required
                      min={0}
                      step="0.01"
                      value={item.unitPrice}
                      onChange={e => handleLineItemChange(idx, 'unitPrice', Number(e.target.value))}
                      className="w-full text-xs p-2 bg-white border rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-right"
                    />
                  </div>

                  <div className="col-span-4 md:col-span-2 space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Quantity</label>
                    <input 
                      type="number"
                      required
                      min={1}
                      value={item.quantity}
                      onChange={e => handleLineItemChange(idx, 'quantity', Number(e.target.value))}
                      className="w-full text-xs p-2 bg-white border rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-right"
                    />
                  </div>

                  <div className="col-span-3 md:col-span-2 font-mono text-right text-slate-700 font-bold self-center pt-2">
                    {settings.currency}{(item.quantity * item.unitPrice).toFixed(2)}
                  </div>

                  <div className="col-span-1 text-center self-center pt-2 md:pt-0">
                    <button 
                      type="button" 
                      onClick={() => handleRemoveLineItem(idx)}
                      className="text-rose-600 hover:bg-rose-50 p-2 rounded-full transition"
                      disabled={lineItems.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 border-t pt-4">
            <div className="space-y-1">
              <label className="text-xs text-slate-500 font-medium">Public Shipping Notes & Payment Directions</label>
              <textarea 
                rows={2}
                placeholder="Include shipping detail, bank accounts, or PO details..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border rounded-lg focus:outline-none"
              />
            </div>

            {/* Live totals checklist */}
            <div className="bg-slate-50 p-4.5 rounded-2xl border flex flex-col md:flex-row md:justify-between items-start md:items-center gap-4 text-xs font-sans text-slate-600">
              <div className="space-y-1.5">
                <div>Selected Company Base VAT: <strong className="font-mono">{settings.vatRate}%</strong></div>
                <div>Terms: Due upon presentation or within 30 days maximum.</div>
              </div>
              <div className="space-y-2 text-right w-full md:w-auto font-sans" id="invoice-builder-sums">
                <div>Subtotal: <span className="font-mono font-bold text-slate-800 ml-2">{settings.currency}{subtotal.toFixed(2)}</span></div>
                <div>VAT Aggregate: <span className="font-mono font-bold text-slate-800 ml-2">{settings.currency}{taxAmount.toFixed(2)}</span></div>
                <div className="text-base font-semibold text-slate-900 border-t pt-2">Total Amount Receivable: <span className="font-mono font-black text-indigo-700 ml-2">{settings.currency}{total.toFixed(2)}</span></div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <button 
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-4 py-2 border rounded-xl text-slate-500 hover:bg-slate-50"
            >
              Cancel Creation
            </button>
            <button 
              type="submit"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs"
            >
              Commit & Save Draft Invoice
            </button>
          </div>
        </form>
      )}

      {/* SINGLE INVOICE PDF/HTML DISPLAY SHEET */}
      {selectedInvoice && (
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-md space-y-6" id="invoice-pdf-pane">
          {/* Quick panel action bars */}
          <div className="flex justify-between items-center border-b pb-4 mb-4 select-none print:hidden">
            <span className="text-xs bg-slate-100 text-slate-600 border px-3 py-1.5 rounded-lg font-sans font-medium">
              Contract No: <strong className="font-mono">{selectedInvoice.invoiceNumber}</strong>
            </span>
            <div className="flex gap-2">
              <button 
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 border hover:bg-slate-50 rounded-lg text-xs font-sans font-semibold text-slate-600 transition"
              >
                <Printer className="h-4 w-4" /> Print PDF View
              </button>
              <button 
                onClick={() => setSelectedInvoice(null)}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-750 text-white hover:bg-indigo-700 rounded-lg text-xs font-sans font-semibold transition"
              >
                Return to Directory
              </button>
            </div>
          </div>

          {/* REAL CORPORATE INVOICE HEADER */}
          <div className="border border-slate-200 rounded-xl p-8 space-y-8 bg-white" id="invoice-statutory-sheet">
            <div className="flex flex-col md:flex-row md:justify-between border-b pb-6 gap-6">
              <div>
                <span className="text-[10px] uppercase font-mono tracking-widest bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded inline-block font-semibold mb-2">Kingsway Group ERP</span>
                <h3 className="text-xl font-sans font-bold text-slate-900 tracking-tight">{settings.companyName}</h3>
                <p className="text-xs text-slate-400 mt-2 font-sans leading-relaxed max-w-xs">{settings.address}</p>
                <p className="text-xs text-slate-450 mt-1 font-mono">Email: {settings.email} | Tel: {settings.phone}</p>
              </div>
              <div className="text-left md:text-right font-sans">
                <h4 className="text-3xl font-light text-indigo-650 font-sans tracking-tight uppercase">INVOICE</h4>
                <div className="mt-4 space-y-1 text-xs">
                  <div>Reference No: <span className="font-mono font-bold text-slate-800">{selectedInvoice.invoiceNumber}</span></div>
                  <div>Issued: <span className="font-mono text-slate-650">{selectedInvoice.date}</span></div>
                  <div>Payment Term: <span className="font-mono text-slate-650">30 Days Net</span></div>
                  <div>Due Date: <span className="font-mono text-rose-600 font-bold">{selectedInvoice.dueDate}</span></div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <h5 className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">Billed Customer / Corporate Partner</h5>
                <p className="text-sm font-sans font-bold text-slate-800">{selectedInvoice.customerName}</p>
                <p className="text-xs text-slate-450 mt-1 font-sans">{selectedInvoice.customerEmail}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <h5 className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">Corporate Dispatch Accounts</h5>
                <p className="text-xs text-slate-600 leading-relaxed font-sans">VAT Registration No: <strong className="font-mono">GB 839 2018 19</strong></p>
                <p className="text-xs text-slate-600 leading-relaxed font-sans mt-1">Payment Method: <span className="font-mono font-medium">BACS direct transfer to corporate bank accounts.</span></p>
              </div>
            </div>

            {/* Itemized Table */}
            <table className="w-full text-left font-sans text-xs border-t">
              <thead>
                <tr className="bg-slate-50 border-b font-mono text-[9px] uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Catalog Product SKU & description</th>
                  <th className="py-3 px-4 text-right">Unit Price</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4 text-right">Aggregate (ex VAT)</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-700">
                {selectedInvoice.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/20">
                    <td className="py-3 px-4">
                      <div className="font-mono text-[10px] bg-slate-100 inline-block px-1.5 py-0.5 rounded text-slate-600 mb-1 font-semibold">{item.productId}</div>
                      <h6 className="font-semibold text-slate-800">{item.productName}</h6>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">
                      {settings.currency}{item.unitPrice.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {settings.currency}{(item.quantity * item.unitPrice).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Sum section */}
            <div className="flex flex-col md:flex-row md:justify-between items-start gap-4 pt-4 border-t">
              <div className="p-4 bg-yellow-50/50 rounded-xl border border-yellow-100 max-w-sm text-xs text-slate-500">
                <span className="font-sans font-bold text-yellow-800 block mb-1">Standard Payment Directives</span>
                <p className="leading-relaxed">This invoice represents statutory operations governed under state law. Kindly transfer funds to our Lloyds account referencing invoice ID. Late payments invoke state penalties.</p>
              </div>
              <div className="text-right space-y-2 text-xs font-sans text-slate-500 min-w-[200px]" id="invoice-total-summary-card">
                <div className="flex justify-between">
                  <span>Gross subtotal:</span>
                  <span className="font-mono font-semibold text-slate-700">{settings.currency}{selectedInvoice.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>VAT ({selectedInvoice.taxRate * 100}%):</span>
                  <span className="font-mono font-semibold text-slate-700">{settings.currency}{selectedInvoice.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900 border-t pt-2">
                  <span>Invoice Total:</span>
                  <span className="font-mono text-indigo-700 font-extrabold">{settings.currency}{selectedInvoice.total.toFixed(2)}</span>
                </div>
                <div className="pt-2">
                  <span className="font-mono font-semibold text-[10px] tracking-wider uppercase bg-emerald-50 text-emerald-800 border px-2 py-0.5 rounded">
                    Status: {selectedInvoice.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t pt-8 pb-4 flex flex-col md:flex-row md:justify-between text-xs text-slate-400 gap-4" id="invoice-signatures-footer">
              <div>
                <p>Authorized Signature: _______________________</p>
                <p className="text-[10px] mt-2 text-slate-400">Marcus Broadus, Head of Operations, Kingsway Group</p>
              </div>
              <div className="text-left md:text-right text-[10px] font-mono leading-relaxed max-w-xs">
                Printed: {new Date().toLocaleDateString()}<br />
                Generated using Apex Small Business ERP Core. Registered in England & Wales.
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
