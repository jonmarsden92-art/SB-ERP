/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Product, BomItem } from '../types';
import { 
  Plus, 
  Search, 
  Boxes, 
  AlertTriangle, 
  ChevronRight, 
  Briefcase, 
  Edit2, 
  Trash2, 
  Layers, 
  Tag, 
  ArrowUpDown,
  TrendingUp,
  X,
  GitFork,
  Play,
  Check
} from 'lucide-react';

interface InventoryViewProps {
  products: Product[];
  productBoms?: Record<string, BomItem[]>;
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  settings: { currency: string };
  currentRole: { id: string; name: string; permissions: string[] };
  onNavigateToTab?: (tab: string, initialSku?: string) => void;
  onAssembleProduct?: (sku: string, qty: number) => boolean;
}

export default function InventoryView({
  products,
  productBoms = {},
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  settings,
  currentRole,
  onNavigateToTab,
  onAssembleProduct
}: InventoryViewProps) {
  const canCreate = currentRole.permissions.includes('inventory:create');
  const canEdit = currentRole.permissions.includes('inventory:edit');
  const canDelete = currentRole.permissions.includes('inventory:delete');

  // Local states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Low Stock' | 'Healthy'>('All');
  
  // Modals / Panels toggles
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [assemblingProduct, setAssemblingProduct] = useState<Product | null>(null);
  const [assembleQty, setAssembleQty] = useState<number>(5);
  const [adjustmentValue, setAdjustmentValue] = useState(0);
  const [adjustmentNotes, setAdjustmentNotes] = useState('');

  // Form Fields
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('Hardware');
  const [newQty, setNewQty] = useState(10);
  const [newReorder, setNewReorder] = useState(5);
  const [newCost, setNewCost] = useState(10.00);
  const [newSell, setNewSell] = useState(25.00);
  const [newSupplier, setNewSupplier] = useState('');

  // Categories list
  const categories = ['All', ...Array.from(new Set(products.map(p => p.category)))];

  // Filtering logic
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.supplier.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    
    const isLow = p.quantity <= p.reorderPoint;
    const matchesStatus = statusFilter === 'All' || 
                          (statusFilter === 'Low Stock' && isLow) || 
                          (statusFilter === 'Healthy' && !isLow);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Actions
  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSku || !newName) return;
    onAddProduct({
      sku: newSku,
      name: newName,
      description: newDesc,
      category: newCategory,
      quantity: Number(newQty),
      reorderPoint: Number(newReorder),
      costPrice: Number(newCost),
      sellingPrice: Number(newSell),
      supplier: newSupplier
    });
    // Reset Form
    setNewSku('');
    setNewName('');
    setNewDesc('');
    setNewQty(10);
    setNewReorder(5);
    setNewCost(10);
    setNewSell(25);
    setNewSupplier('');
    setIsNewModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    onUpdateProduct(editingProduct);
    setEditingProduct(null);
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct) return;
    const updatedQty = Math.max(0, adjustingProduct.quantity + adjustmentValue);
    onUpdateProduct({
      ...adjustingProduct,
      quantity: updatedQty
    });
    setAdjustingProduct(null);
    setAdjustmentValue(0);
    setAdjustmentNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-150 shadow-sm" id="inventory-header">
        <div>
          <h2 className="text-xl font-sans font-semibold text-slate-800 tracking-tight flex items-center gap-2">
            <Boxes className="h-5 w-5 text-indigo-600" />
            Inventory & Asset Catalog
          </h2>
          <p className="text-sm text-slate-500 mt-1">Regulate reorder volumes, track product gross margins, and schedule supplier procurements.</p>
        </div>
        <button 
          onClick={() => {
            if (!canCreate) {
              alert('Access Denied: Your active role does not possess the inventory:create permission token.');
              return;
            }
            setIsNewModalOpen(true);
          }}
          className={`flex items-center justify-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-sans font-medium transition duration-150 ${
            canCreate ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60'
          }`}
          id="btn-add-sku"
          title={canCreate ? 'Maturity registration' : 'Locked - needs inventory:create'}
        >
          <Plus className="h-4 w-4" />
          Add Material SKU
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4" id="inventory-filters">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-450" />
            <input 
              type="text" 
              placeholder="Search by SKU, item name or primary supplier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-500 rounded-xl text-sm font-sans text-slate-700"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-lg bg-slate-100 p-0.5" id="stock-status-toggle">
              {(['All', 'Low Stock', 'Healthy'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1 text-xs font-sans font-medium rounded-md transition duration-150 ${
                    statusFilter === status 
                      ? 'bg-white text-indigo-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-white px-3 py-1.5 border border-slate-200 text-slate-600 text-xs rounded-lg focus:outline-none focus:border-indigo-500 font-sans"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Table Grid */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="inventory-grid">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-mono text-[10px] uppercase tracking-wider">
                <th className="py-4.5 px-6">SKU & Product description</th>
                <th className="py-4.5 px-4">Category</th>
                <th className="py-4.5 px-4 text-right">Available Qty</th>
                <th className="py-4.5 px-4 text-right">Cost price</th>
                <th className="py-4.5 px-4 text-right">Selling Price</th>
                <th className="py-4.5 px-4 text-right">Gross margin</th>
                <th className="py-4.5 px-6 text-center">Status & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 text-sm font-sans">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-sm font-sans">
                    No matching catalog entries or SKUs located in active databases.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLow = p.quantity <= p.reorderPoint;
                  const marginPct = p.sellingPrice > 0 
                    ? ((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100 
                    : 0;

                  const hasBom = productBoms && productBoms[p.sku] && productBoms[p.sku].length > 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-4 px-6 max-w-sm">
                        <div className="font-mono text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded inline-block mb-1.5">{p.sku}</div>
                        <h4 className="font-sans font-semibold text-slate-800">{p.name}</h4>
                        <p className="text-xs text-slate-400 font-sans mt-0.5 line-clamp-1">{p.description}</p>
                        <p className="text-[10px] text-slate-505 font-mono mt-1">Supplier: {p.supplier}</p>
                        {hasBom && (
                          <button
                            onClick={() => onNavigateToTab && onNavigateToTab('BOM', p.sku)}
                            className="mt-2 inline-flex items-center gap-1 text-[10px] bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 border border-indigo-150 px-2 py-0.5 rounded-lg font-sans font-bold transition duration-150 cursor-pointer"
                            title="Open Bills of Materials interactive configuration tree specs for this item"
                          >
                            <GitFork className="h-3 w-3 text-indigo-600 group-hover:text-white" /> BOM Assembly ({productBoms[p.sku].length} components)
                          </button>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full text-xs font-medium font-sans">
                          {p.category}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span className={`font-mono font-bold block ${isLow ? 'text-rose-600' : 'text-slate-800'}`}>
                          {p.quantity} units
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">Safety Floor: {p.reorderPoint}</span>
                      </td>
                      <td className="py-4 px-4 text-right font-mono">
                        {settings.currency}{p.costPrice.toFixed(2)}
                      </td>
                      <td className="py-4 px-2 text-right font-mono">
                        {settings.currency}{p.sellingPrice.toFixed(2)}
                      </td>
                      <td className="py-4 px-2 text-right font-mono text-emerald-600 font-medium">
                        {marginPct.toFixed(1)}%
                      </td>
                      <td className="py-4 px-6 text-center">
                        <div className="flex flex-col items-center justify-center gap-2">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-600 text-[10px] px-2 py-0.5 rounded-full font-semibold border border-rose-100 animate-pulse">
                              <AlertTriangle className="h-3 w-3" /> LOW STOCK
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[10px] px-2 py-0.5 rounded-full font-medium border border-emerald-100">
                              OPTIMAL STOCK
                            </span>
                          )}
                          <div className="flex items-center gap-2 mt-1">
                            {hasBom && (
                              <button 
                                onClick={() => {
                                  if (!canEdit) {
                                    alert('Access Denied: Your active role does not possess the inventory:edit permission token.');
                                    return;
                                  }
                                  setAssemblingProduct(p);
                                }}
                                className="text-xs font-bold px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded transition flex items-center gap-1"
                                title="Execute a manufacturing/assembly order to build finished stock"
                              >
                                <Play className="h-2.5 w-2.5 fill-current" /> Build
                              </button>
                            )}
                            <button 
                              onClick={() => {
                                if (!canEdit) {
                                  alert('Access Denied: Your active role does not possess the inventory:edit permission token.');
                                  return;
                                }
                                setAdjustingProduct(p);
                              }}
                              className={`text-xs font-semibold px-2 py-1 rounded transition ${
                                canEdit ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-105 bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                              }`}
                              title={canEdit ? 'Direct Audit Qty' : 'Action Locked'}
                            >
                              Count
                            </button>
                            <button 
                              onClick={() => {
                                if (!canEdit) {
                                  alert('Access Denied: Your active role does not possess the inventory:edit permission token.');
                                  return;
                                }
                                setEditingProduct(p);
                              }}
                              className={`p-1 rounded transition ${
                                canEdit ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600' : 'bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                              }`}
                              title={canEdit ? 'Edit Details' : 'Action Locked'}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button 
                              onClick={() => {
                                if (!canDelete) {
                                  alert('Access Denied: Your active role does not possess the inventory:delete permission token.');
                                  return;
                                }
                                onDeleteProduct(p.id);
                              }}
                              className={`p-1 rounded transition ${
                                canDelete ? 'bg-rose-50 hover:bg-rose-100 text-rose-600' : 'bg-slate-55 bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                              }`}
                              title={canDelete ? 'Discontinue SKU' : 'Action Locked'}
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

      {/* MODAL: Create Product */}
      {isNewModalOpen && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-6 relative">
            <button 
              onClick={() => setIsNewModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-sans font-semibold text-slate-800 tracking-tight border-b pb-3 mb-4">Register New SKU Card</h3>
            <form onSubmit={handleCreate} className="space-y-4 font-sans text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans">SKU / Part Code</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. KWY-S100"
                    value={newSku} 
                    onChange={e => setNewSku(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans">Product Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Custom Damper Lock"
                    value={newName} 
                    onChange={e => setNewName(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans text-xs" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-medium font-sans">Engineering Description</label>
                <textarea 
                  rows={2}
                  placeholder="Operational spec sheet detail, safety indices, etc."
                  value={newDesc} 
                  onChange={e => setNewDesc(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans text-xs" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans">Category</label>
                  <select 
                    value={newCategory} 
                    onChange={e => setNewCategory(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans text-xs"
                  >
                    <option value="Hardware">Hardware</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Consumables">Consumables</option>
                    <option value="Packaging">Packaging</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans">Primary Supplier Vendor</label>
                  <input 
                    type="text" 
                    placeholder="Supplier Name Ltd"
                    value={newSupplier} 
                    onChange={e => setNewSupplier(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans text-xs" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 border-t pt-3">
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans block">Starting Qty</label>
                  <input 
                    type="number" 
                    required
                    min={0}
                    value={newQty} 
                    onChange={e => setNewQty(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans block">Reorder Guard</label>
                  <input 
                    type="number" 
                    required
                    min={0}
                    value={newReorder} 
                    onChange={e => setNewReorder(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans block">Cost Price ({settings.currency})</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    min={0}
                    value={newCost} 
                    onChange={e => setNewCost(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans block">Sell Price ({settings.currency})</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    min={0}
                    value={newSell} 
                    onChange={e => setNewSell(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs" 
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button 
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition"
                >
                  Commit Catalog Registry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Product */}
      {editingProduct && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-6 relative">
            <button 
              onClick={() => setEditingProduct(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-sans font-semibold text-slate-800 tracking-tight border-b pb-3 mb-4">Edit Product: {editingProduct.sku}</h3>
            <form onSubmit={handleEditSubmit} className="space-y-4 font-sans text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans">SKU Code (Readonly)</label>
                  <input 
                    type="text" 
                    disabled
                    value={editingProduct.sku}
                    className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-400 font-mono text-xs cursor-not-allowed" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans">Product Name</label>
                  <input 
                    type="text" 
                    required
                    value={editingProduct.name} 
                    onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans text-xs" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-medium font-sans">Product Specification Description</label>
                <textarea 
                  rows={2}
                  value={editingProduct.description} 
                  onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans text-xs" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans">Category</label>
                  <input 
                    type="text" 
                    required
                    value={editingProduct.category} 
                    onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans">Supplier</label>
                  <input 
                    type="text" 
                    required
                    value={editingProduct.supplier} 
                    onChange={e => setEditingProduct({ ...editingProduct, supplier: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t pt-3">
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans block">Reorder Guard Point</label>
                  <input 
                    type="number" 
                    required
                    min={0}
                    value={editingProduct.reorderPoint}
                    onChange={e => setEditingProduct({ ...editingProduct, reorderPoint: Number(e.target.value) })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans block">Cost Price ({settings.currency})</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    min={0}
                    value={editingProduct.costPrice}
                    onChange={e => setEditingProduct({ ...editingProduct, costPrice: Number(e.target.value) })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 font-medium font-sans block">Selling Price ({settings.currency})</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    min={0}
                    value={editingProduct.sellingPrice}
                    onChange={e => setEditingProduct({ ...editingProduct, sellingPrice: Number(e.target.value) })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs" 
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button 
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition"
                >
                  Save Specification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Count Adjustment */}
      {adjustingProduct && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setAdjustingProduct(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-sans font-semibold text-slate-800 tracking-tight border-b pb-3 mb-3">Adjust Stock Count</h3>
            <div className="space-y-3 font-sans text-xs mb-4">
              <p className="text-slate-500">Currently registered quantity of <strong className="font-mono">{adjustingProduct.sku}</strong> in storage:</p>
              <div className="p-3 bg-slate-50 border rounded-xl flex justify-between items-center">
                <span className="font-medium text-slate-600">Previous on hand tally</span>
                <span className="font-mono font-bold text-slate-800 text-sm">{adjustingProduct.quantity} units</span>
              </div>
            </div>
            <form onSubmit={handleAdjustSubmit} className="space-y-4 font-sans text-xs">
              <div className="space-y-1">
                <label className="text-slate-500 font-medium">Quantity Delta (+ intake, - dispatch)</label>
                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    onClick={() => setAdjustmentValue(prev => prev - 10)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold w-12"
                  >
                    -10
                  </button>
                  <button 
                    type="button"
                    onClick={() => setAdjustmentValue(prev => prev - 1)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold w-10"
                  >
                    -1
                  </button>
                  <input 
                    type="number"
                    required
                    value={adjustmentValue}
                    onChange={(e) => setAdjustmentValue(Number(e.target.value))}
                    className="flex-1 p-2 text-center border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono font-bold bg-white text-sm"
                  />
                  <button 
                    type="button"
                    onClick={() => setAdjustmentValue(prev => prev + 1)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold w-10"
                  >
                    +1
                  </button>
                  <button 
                    type="button"
                    onClick={() => setAdjustmentValue(prev => prev + 10)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold w-12"
                  >
                    +10
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-indigo-100 bg-indigo-50/50 flex justify-between items-center text-xs">
                <span className="font-bold text-indigo-800">Target Projected Count:</span>
                <span className="font-mono font-bold text-indigo-900 text-sm">{Math.max(0, adjustingProduct.quantity + adjustmentValue)} units</span>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-medium">Audit Note / Reason</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Q4 Tally audit / Supplier delivery #110"
                  value={adjustmentNotes}
                  onChange={e => setAdjustmentNotes(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button 
                  type="button"
                  onClick={() => setAdjustingProduct(null)}
                  className="px-4 py-2 border rounded-lg text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition"
                >
                  Commit Ledger Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Execute BOM Physical Assembly Run */}
      {assemblingProduct && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-2xl w-full max-w-xl p-6 relative flex flex-col max-h-[90vh]">
            <button 
              onClick={() => setAssemblingProduct(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition"
            >
              <X className="h-5 w-5" />
            </button>
            
            <div className="border-b pb-3.5 mb-4">
              <span className="text-[9px] font-mono font-bold tracking-wider text-indigo-650 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full uppercase">
                Interactive Assembly Order
              </span>
              <h3 className="text-base font-sans font-bold text-slate-800 tracking-tight mt-1">
                Execute Batch Assembly for SKU: <span className="font-mono text-indigo-700">{assemblingProduct.sku}</span>
              </h3>
              <p className="text-xs text-slate-450 text-slate-400 mt-1">
                Trigger a live micro-production run to deduct raw composite assemblies from stock and assemble the target finished SKU.
              </p>
            </div>

            {/* Batch Size Selector Control */}
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3.5 mb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-slate-700 block">Assembly Run Size:</span>
                  <span className="text-slate-500 text-[11px]">How many units of {assemblingProduct.sku} to construct?</span>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    onClick={() => setAssembleQty(prev => Math.max(1, prev - 10))}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded font-bold font-mono min-w-10 text-xs text-slate-600 transition shadow-xs"
                  >
                    -10
                  </button>
                  <button 
                    type="button"
                    onClick={() => setAssembleQty(prev => Math.max(1, prev - 1))}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded font-bold font-mono min-w-8 text-xs text-slate-600 transition shadow-xs"
                  >
                    -1
                  </button>
                  <input 
                    type="number"
                    min="1"
                    required
                    value={assembleQty}
                    onChange={(e) => setAssembleQty(Math.max(1, Number(e.target.value)))}
                    className="w-16 p-1 text-center border border-slate-200 focus:border-indigo-500 hover:border-slate-300 font-mono font-bold bg-white text-sm focus:outline-none rounded-lg shadow-sm"
                  />
                  <button 
                    type="button"
                    onClick={() => setAssembleQty(prev => prev + 1)}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded font-bold font-mono min-w-8 text-xs text-slate-600 transition shadow-xs"
                  >
                    +1
                  </button>
                  <button 
                    type="button"
                    onClick={() => setAssembleQty(prev => prev + 10)}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded font-bold font-mono min-w-10 text-xs text-slate-600 transition shadow-xs"
                  >
                    +10
                  </button>
                </div>
              </div>
            </div>

            {/* Materials Breakdown Tally */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 max-h-[40vh] mb-4 font-sans text-xs">
              <h4 className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold mb-2">
                Recursive Materials Allocation Tally
              </h4>

              <div className="space-y-2">
                {(() => {
                  if (!assemblingProduct) return null;
                  const boms = productBoms[assemblingProduct.sku] || [];
                  const gatherRequirements = (items: BomItem[], multiplier: number, list: Record<string, { sku: string; name: string; needed: number }> = {}) => {
                    items.forEach(item => {
                      const totalNeeded = item.quantity * multiplier;
                      if (!list[item.sku]) {
                        list[item.sku] = { sku: item.sku, name: item.name, needed: 0 };
                      }
                      list[item.sku].needed += totalNeeded;
                      if (item.subBom && item.subBom.length > 0) {
                        gatherRequirements(item.subBom, totalNeeded, list);
                      }
                    });
                    return Object.values(list);
                  };

                  const reqs = gatherRequirements(boms, assembleQty);
                  if (reqs.length === 0) {
                    return (
                      <p className="text-xs text-slate-400 italic">No flat components configured inside this Bill of Materials catalog.</p>
                    );
                  }

                  return reqs.map(mat => {
                    const catalogProd = products.find(p => p.sku === mat.sku);
                    const onHand = catalogProd ? catalogProd.quantity : 0;
                    const shortfall = Math.max(0, mat.needed - onHand);
                    const isInsufficient = shortfall > 0;

                    return (
                      <div 
                        key={mat.sku} 
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs transition ${
                          isInsufficient 
                            ? 'bg-rose-50/40 border-rose-150/60' 
                            : 'bg-emerald-50/15 border-emerald-100/60'
                        }`}
                      >
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.2 rounded leading-none shrink-0">
                              {mat.sku}
                            </span>
                            <span className="font-semibold text-slate-800 truncate leading-snug">
                              {mat.name}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1">
                            Required for run: <span className="font-bold text-slate-600 font-mono">{mat.needed} units</span>
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <span className={`font-mono font-bold block ${isInsufficient ? 'text-rose-600' : 'text-slate-700'}`}>
                            On Hand: {onHand} units
                          </span>
                          {isInsufficient ? (
                            <span className="inline-flex items-center bg-rose-100/65 text-rose-700 text-[9px] px-1.5 py-0.2 rounded-full font-bold ml-1 border border-rose-200 mt-0.5 leading-none shrink-0 uppercase animate-pulse">
                              shortage {shortfall}
                            </span>
                          ) : (
                            <span className="inline-flex items-center bg-emerald-100/40 text-emerald-700 text-[9px] px-1.5 py-0.2 rounded-full font-bold ml-1 border border-emerald-250 mt-0.5 leading-none shrink-0 uppercase">
                              Covered
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Feasibility Alert Status Block */}
            {(() => {
              if (!assemblingProduct) return null;
              const boms = productBoms[assemblingProduct.sku] || [];
              const gatherRequirements = (items: BomItem[], multiplier: number, list: Record<string, { sku: string; name: string; needed: number }> = {}) => {
                items.forEach(item => {
                  const totalNeeded = item.quantity * multiplier;
                  if (!list[item.sku]) {
                    list[item.sku] = { sku: item.sku, name: item.name, needed: 0 };
                  }
                  list[item.sku].needed += totalNeeded;
                  if (item.subBom && item.subBom.length > 0) {
                    gatherRequirements(item.subBom, totalNeeded, list);
                  }
                });
                return Object.values(list);
              };

              const materials = gatherRequirements(boms, assembleQty);
              const shortages = materials.filter(m => {
                const cp = products.find(prod => prod.sku === m.sku);
                return (cp ? cp.quantity : 0) < m.needed;
              });
              const hasShortages = shortages.length > 0;

              return (
                <div className="space-y-4">
                  {hasShortages ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-xs flex gap-2 items-start shadow-xs">
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <h5 className="font-bold">Assembly Order Locked</h5>
                        <p className="mt-0.5 text-slate-600">
                          Insufficient inventories in storage to support this production run. Please procure resources via the Bills of Material (BOM) manager workspace or update stock registers.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-150 text-emerald-800 rounded-xl text-xs flex gap-2 items-start shadow-xs">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5 bg-white border border-emerald-300 rounded-full p-0.5" />
                      <div>
                        <h5 className="font-bold text-emerald-900">High-Integrity Stock Check Passed</h5>
                        <p className="mt-0.5 text-emerald-700 font-sans">
                          All nested assembly components have verified inventory coverage. Ready for immediate build run execution.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                    <button 
                      type="button"
                      onClick={() => setAssemblingProduct(null)}
                      className="px-4 py-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition font-sans text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button 
                      type="button"
                      disabled={hasShortages}
                      onClick={() => {
                        if (onAssembleProduct && assemblingProduct) {
                          const done = onAssembleProduct(assemblingProduct.sku, assembleQty);
                          if (done) {
                            alert(`Success! Successfully executed physical assembly run of ${assembleQty} units for SKU ${assemblingProduct.sku}.\n\nRaw materials stocks deducted and finished stock credited.`);
                            setAssemblingProduct(null);
                          }
                        }
                      }}
                      className={`px-4.5 py-2 rounded-lg font-sans font-bold text-xs transition flex items-center gap-1.5 shadow-sm ${
                        hasShortages 
                          ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed' 
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Execute Assembly Build
                    </button>
                  </div>
                </div>
              );
            })()}

          </div>
        </div>
      )}

    </div>
  );
}
