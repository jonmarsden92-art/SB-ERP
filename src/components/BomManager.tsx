/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Product, BomItem } from '../types';
import { 
  Boxes, 
  GitFork, 
  UploadCloud, 
  FileCode, 
  Download, 
  Clipboard, 
  Check, 
  AlertTriangle, 
  CheckCircle2, 
  Sparkles, 
  Info, 
  Trash2, 
  Play, 
  Layers, 
  CornerDownRight, 
  ChevronRight, 
  ChevronDown, 
  FileText,
  Search,
  Settings,
  X,
  Plus,
  RefreshCw,
  ShoppingBag,
  Coins
} from 'lucide-react';

interface BomManagerProps {
  products: Product[];
  productBoms: Record<string, BomItem[]>;
  onUpdateBoms: (updated: Record<string, BomItem[]>) => void;
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  settings: { currency: string };
  currentRole: { id: string; name: string; permissions: string[] };
  selectedSku?: string;
  onSelectSku?: (sku: string) => void;
  onAssembleProduct?: (sku: string, qty: number) => boolean;
}

export default function BomManager({
  products,
  productBoms,
  onUpdateBoms,
  onAddProduct,
  settings,
  currentRole,
  selectedSku,
  onSelectSku,
  onAssembleProduct
}: BomManagerProps) {
  const [localProductSku, setLocalProductSku] = useState<string>('KWY-A100');
  const selectedProductSku = selectedSku || localProductSku;
  const setSelectedProductSku = onSelectSku || setLocalProductSku;

  const [dragActive, setDragActive] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
  const [rawJsonPaste, setRawJsonPaste] = useState<string>('');
  const [isPasting, setIsPasting] = useState<boolean>(false);
  const [copiedSku, setCopiedSku] = useState<boolean>(false);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    'KWY-W500': true,
    'KWY-H300': true,
    'KWY-S900': true,
  });

  // Batch production simulator state
  const [simBatchSize, setSimBatchSize] = useState<number>(10);
  const [simulationShortages, setSimulationShortages] = useState<any[]>([]);
  const [simulationSuccessMsg, setSimulationSuccessMsg] = useState<string | null>(null);

  // Filter list of products that can have a BOM in our system (usually core products)
  const [searchTerm, setSearchTerm] = useState('');
  const filteredProductsForSelect = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeProduct = products.find(p => p.sku === selectedProductSku);
  const activeBom = productBoms[selectedProductSku] || [];

  // Toggle tree node expansion
  const toggleExpand = (sku: string) => {
    setExpandedNodes(prev => ({
      ...prev,
      [sku]: !prev[sku]
    }));
  };

  // Safe recursion to check folder structure
  const hasSubComponents = (item: BomItem) => {
    return item.subBom && item.subBom.length > 0;
  };

  // Recursive engineering cost rollup calculation
  const getRolledCost = (bomItems: BomItem[]): number => {
    return bomItems.reduce((sum, item) => {
      const catalogProd = products.find(p => p.sku === item.sku);
      const baseCost = catalogProd ? catalogProd.costPrice : (item.costPrice || 0);
      
      const componentCost = item.subBom && item.subBom.length > 0 
        ? getRolledCost(item.subBom) 
        : baseCost;
      
      return sum + (componentCost * item.quantity);
    }, 0);
  };

  // Count items recursively in BOM
  const getBOMTotalPartsCount = (bomItems: BomItem[]): number => {
    return bomItems.reduce((sum, item) => {
      const childCount = item.subBom && item.subBom.length > 0 
        ? getBOMTotalPartsCount(item.subBom) 
        : 0;
      return sum + 1 + childCount;
    }, 0);
  };

  // Collect flat list of all leaf materials and parts (with nested quantities multiplied accordingly!)
  const collectMaterialsRollup = (
    bomItems: BomItem[], 
    multiplier: number = 1, 
    level: number = 1,
    accList: Record<string, { sku: string; name: string; requiredQty: number; level: number; category?: string; costPrice?: number; supplier?: string }> = {}
  ) => {
    bomItems.forEach(item => {
      const totalQtyRequired = item.quantity * multiplier;
      
      // If it has subBoms, it's an assembly itself, let's include it, but also collect its children!
      if (item.subBom && item.subBom.length > 0) {
        if (!accList[item.sku]) {
          accList[item.sku] = { 
            sku: item.sku, 
            name: item.name, 
            requiredQty: 0, 
            level,
            category: item.category,
            costPrice: item.costPrice,
            supplier: item.supplier
          };
        }
        accList[item.sku].requiredQty += totalQtyRequired;
        
        collectMaterialsRollup(item.subBom, totalQtyRequired, level + 1, accList);
      } else {
        // It's a leaf component base raw material
        if (!accList[item.sku]) {
          accList[item.sku] = { 
            sku: item.sku, 
            name: item.name, 
            requiredQty: 0, 
            level,
            category: item.category,
            costPrice: item.costPrice,
            supplier: item.supplier
          };
        }
        accList[item.sku].requiredQty += totalQtyRequired;
      }
    });
    return Object.values(accList);
  };

  // Run the batch feasibility assessment
  useEffect(() => {
    if (!activeBom || activeBom.length === 0) {
      setSimulationShortages(prev => prev.length === 0 ? prev : []);
      return;
    }
    const rolledMaterials = collectMaterialsRollup(activeBom, simBatchSize);
    const shortagesList = rolledMaterials.map(mat => {
      const catalogProd = products.find(p => p.sku === mat.sku);
      const onHand = catalogProd ? catalogProd.quantity : 0;
      const shortfall = Math.max(0, mat.requiredQty - onHand);
      return {
        ...mat,
        onHand,
        shortfall,
        isNotInCatalog: !catalogProd
      };
    });
    setSimulationShortages(shortagesList);
  }, [selectedProductSku, productBoms[selectedProductSku], simBatchSize, products]);

  // Bulk Register missing catalog SKUs from simulated shortages
  const handleRegisterMissingSkus = () => {
    const unregistered = simulationShortages.filter(s => s.isNotInCatalog);
    if (unregistered.length === 0) return;
    
    let count = 0;
    unregistered.forEach(item => {
      onAddProduct({
        sku: item.sku,
        name: item.name,
        category: item.category || 'Hardware',
        description: `Auto-cataloged material component from BOM of SKU: ${selectedProductSku}`,
        quantity: 0, // initially zero stock
        reorderPoint: 10,
        costPrice: item.costPrice || 5.00,
        sellingPrice: (item.costPrice || 5.00) * 1.8, // 80% mark-up fallback
        supplier: item.supplier || 'Dynamic Partner Supply'
      });
      count++;
    });

    setSimulationSuccessMsg(`Successfully registered ${count} components into your active system catalog. Stock counts are currently 0; proceed to purchase delta.`);
    setTimeout(() => {
      setSimulationSuccessMsg(null);
    }, 5000);
  };

  // Auto-Fulfill missing stock values for simulation
  const handlePurchaseShortfalls = () => {
    // We add quantities to products
    const neededPurchases = simulationShortages.filter(s => s.shortfall > 0);
    if (neededPurchases.length === 0) return;

    neededPurchases.forEach(item => {
      const catalogProd = products.find(p => p.sku === item.sku);
      if (catalogProd) {
        // Trigger simulation of adding stock to make matches
        catalogProd.quantity += item.shortfall;
      } else {
        // If it was missing from the catalog completely, register and stock it
        onAddProduct({
          sku: item.sku,
          name: item.name,
          category: item.category || 'Hardware',
          description: `Auto-cataloged material component from BOM of SKU: ${selectedProductSku}`,
          quantity: item.shortfall, // fulfill stock requirement immediately!
          reorderPoint: 10,
          costPrice: item.costPrice || 2.50,
          sellingPrice: (item.costPrice || 2.50) * 1.8,
          supplier: item.supplier || 'Dynamic Partner Supply'
        });
      }
    });

    setSimulationSuccessMsg(`Stock successfully procured! We posted raw inventory allocations to close the delta shortfall.`);
    setTimeout(() => {
      setSimulationSuccessMsg(null);
    }, 5000);
  };

  // Sample JSON BOM schema template
  const sampleBomTemplate = [
    {
      "sku": "KWY-W500",
      "name": "Double Glazed Safe-Vision Panel",
      "quantity": 1,
      "subBom": [
        {
          "sku": "GLS-RAW-01",
          "name": "Specialty Toughened Glass Section",
          "quantity": 2,
          "costPrice": 42.00,
          "category": "Hardware",
          "supplier": "Pilkington Specialty Glass"
        },
        {
          "sku": "SLT-SIL-99",
          "name": "High-Grade Silicone Sealant Tube",
          "quantity": 1,
          "costPrice": 8.50,
          "category": "Consumables",
          "supplier": "SealTech UK"
        }
      ]
    },
    {
      "sku": "KWY-H300",
      "name": "Magnetic Lock System (A2)",
      "quantity": 1
    }
  ];

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify(sampleBomTemplate, null, 2));
    setCopiedSku(true);
    setTimeout(() => setCopiedSku(false), 2000);
  };

  // Set the preconfigured sample preset
  const handleLoadSampleSetup = () => {
    setRawJsonPaste(JSON.stringify(sampleBomTemplate, null, 2));
    setIsPasting(true);
  };

  // File Upload Handlers (Drag and Drop / input)
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileParsing(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFileParsing(e.target.files[0]);
    }
  };

  const handleFileParsing = (file: File) => {
    setUploadError(null);
    setUploadSuccess(false);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        
        if (validateBomStructure(parsed)) {
          // Commit to state boms map
          const updated = {
            ...productBoms,
            [selectedProductSku]: parsed
          };
          onUpdateBoms(updated);
          setUploadSuccess(true);
          setTimeout(() => setUploadSuccess(false), 3000);
        } else {
          setUploadError("Invalid BOM file schema constraints. The file must be an array of BomItems specifying valid 'sku', 'name' and numerical 'quantity' parameters.");
        }
      } catch (err: any) {
        setUploadError(`Failed to parse file as valid JSON formatting. Syntax error: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  const validateBomStructure = (data: any): boolean => {
    if (!Array.isArray(data)) return false;
    
    const checkItem = (item: any): boolean => {
      if (typeof item !== 'object' || item === null) return false;
      if (typeof item.sku !== 'string' || !item.sku) return false;
      if (typeof item.name !== 'string' || !item.name) return false;
      if (typeof item.quantity !== 'number' || isNaN(item.quantity) || item.quantity <= 0) return false;
      
      if (item.subBom !== undefined) {
        if (!Array.isArray(item.subBom)) return false;
        for (const sub of item.subBom) {
          if (!checkItem(sub)) return false;
        }
      }
      return true;
    };

    for (const topItem of data) {
      if (!checkItem(topItem)) return false;
    }
    return true;
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    setUploadSuccess(false);
    try {
      const parsed = JSON.parse(rawJsonPaste);
      if (validateBomStructure(parsed)) {
        const updated = {
          ...productBoms,
          [selectedProductSku]: parsed
        };
        onUpdateBoms(updated);
        setUploadSuccess(true);
        setIsPasting(false);
        setRawJsonPaste('');
        setTimeout(() => setUploadSuccess(false), 3000);
      } else {
        setUploadError("BOM validation failure. Must be a valid JSON array of objects with non-empty fields 'sku', 'name', 'quantity'.");
      }
    } catch (err: any) {
      setUploadError(`JSON Compile Syntax Error: ${err.message}`);
    }
  };

  const handleRemoveBom = () => {
    if (confirm(`Are you sure you want to remove the Bill of Materials configuration ledger for this SKU?`)) {
      const updated = { ...productBoms };
      delete updated[selectedProductSku];
      onUpdateBoms(updated);
    }
  };

  // Dynamic status badges for tree components
  const getProductStockStatus = (sku: string) => {
    const prod = products.find(p => p.sku === sku);
    if (!prod) return { text: 'Not in Catalog', colorClass: 'bg-amber-100 text-amber-800 border-amber-200' };
    const reorder = prod.quantity <= prod.reorderPoint;
    if (reorder) return { text: `Low stock (${prod.quantity} left)`, colorClass: 'bg-rose-100 text-rose-700 border-rose-200' };
    return { text: `Healthy (${prod.quantity} units)`, colorClass: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
  };

  // Render tree node recursively
  const renderTreeNode = (item: BomItem, keyPrefix: string, indent: number = 0) => {
    const hasSub = hasSubComponents(item);
    const isExpanded = expandedNodes[item.sku] !== false;
    const status = getProductStockStatus(item.sku);
    
    return (
      <div key={`${keyPrefix}-${item.sku}`} className="space-y-1">
        <div 
          onClick={hasSub ? () => toggleExpand(item.sku) : undefined}
          className={`group flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-white hover:bg-slate-50 transition cursor-pointer ${
            indent > 0 ? 'ml-6' : ''
          }`}
          style={{ paddingLeft: `${Math.max(10, indent * 16)}px` }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {hasSub ? (
              <span className="text-slate-400 hover:text-indigo-600 transition">
                {isExpanded ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
              </span>
            ) : (
              <span className="w-4 h-4 flex items-center justify-center shrink-0">
                <CornerDownRight className="h-3.5 w-3.5 text-slate-350" />
              </span>
            )}
            
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-150 px-1.5 py-0.5 rounded leading-none shrink-0">
                  {item.sku}
                </span>
                <span className="text-xs font-semibold text-slate-800 truncate leading-snug">
                  {item.name}
                </span>
                {hasSub && (
                  <span className="bg-slate-100 border border-slate-200 text-slate-500 text-[8px] font-mono font-bold px-1.5 py-0.2 rounded-full uppercase scale-90">
                    SUB-ASSEMBLY
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-450 text-slate-400 mt-0.5 font-sans">
                Draw Factor: <span className="font-mono font-bold text-slate-650 text-slate-705">{item.quantity} units</span> per parent frame.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-[9px] font-mono font-semibold px-2 py-0.5 rounded-full border ${status.colorClass}`}>
              {status.text}
            </span>
            
            {item.costPrice && (
              <span className="text-[10px] text-slate-400 font-mono">
                Est: {settings.currency}{item.costPrice.toFixed(2)}
              </span>
            )}
          </div>
        </div>

        {hasSub && isExpanded && (
          <div className="space-y-1.5 pl-3 border-l border-slate-200 ml-4.5 border-dashed">
            {item.subBom?.map((subItem, subIdx) => 
              renderTreeNode(subItem, `${keyPrefix}-${item.sku}-${subIdx}`, indent + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Dynamic Upper Panel Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs" id="bom-header">
        <div>
          <h2 className="text-xl font-sans font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <GitFork className="h-5 w-5 text-indigo-600" />
            Recursive Bills of Materials (BOM) System
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Map high-integrity nested manufacturing lists, access deep sub-assemblies layout, simulate target batch shortfalls, and rollup raw engineering pricing.
          </p>
        </div>
        
        <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 px-4 py-2 rounded-xl text-indigo-705 text-xs font-mono font-bold">
          <Layers className="h-4 w-4 text-indigo-600 animate-pulse" />
          ACTIVE RECURSIVE ENGINE: ONLINE
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Catalog Selector Deck */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 shadow-xs p-5 space-y-4 flex flex-col max-h-[85vh]">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-3">Product Catalog Ledger</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input 
                type="text"
                placeholder="Filter by SKU or description..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-500 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-[60vh]">
            {filteredProductsForSelect.map(prod => {
              const hasBom = productBoms[prod.sku] && productBoms[prod.sku].length > 0;
              const isSelected = prod.sku === selectedProductSku;
              
              return (
                <div
                  key={prod.id}
                  onClick={() => {
                    setSelectedProductSku(prod.sku);
                    setIsPasting(false);
                    setUploadError(null);
                  }}
                  className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                    isSelected 
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs' 
                      : 'bg-white hover:bg-slate-50 text-slate-750 border-slate-100'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <span className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded inline-block mb-1 z-10 ${
                      isSelected ? 'bg-indigo-600 text-white border border-indigo-500/20' : 'bg-slate-100 text-slate-650'
                    }`}>
                      {prod.sku}
                    </span>
                    <h4 className="text-xs font-bold leading-none truncate">{prod.name}</h4>
                    <p className={`text-[9px] mt-1 truncate ${isSelected ? 'text-slate-350' : 'text-slate-400'}`}>
                      {prod.category} • Cost: {settings.currency}{prod.costPrice.toFixed(0)}
                    </p>
                  </div>

                  <div>
                    {hasBom ? (
                      <span className="bg-emerald-500/10 text-emerald-555 text-[8px] font-mono font-extrabold px-2 py-0.5 rounded-full border border-emerald-500/20 text-emerald-600 shrink-0 uppercase leading-none block">
                        BOM CONFIG
                      </span>
                    ) : (
                      <span className="bg-slate-100 text-slate-405 text-[8px] font-mono font-medium px-2 py-0.5 rounded-full text-slate-400 shrink-0 uppercase leading-none block">
                        FLAT STOCK
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive BOM Inspector & Uploader */}
        <div className="lg:col-span-8 space-y-6">
          
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-6">
            
            {/* Context Product Details */}
            {activeProduct ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 gap-4" id="bom-view-subheader">
                <div>
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold leading-normal">COMPILING RECURSIONS FOR</span>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="bg-slate-100 font-mono text-xs font-bold px-2 py-0.5 rounded border leading-none">{activeProduct.sku}</span>
                    <h3 className="text-base font-bold text-slate-800 leading-none">{activeProduct.name}</h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeBom.length > 0 && (
                    <button
                      onClick={handleRemoveBom}
                      className="flex items-center gap-1 px-3 py-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-sans font-semibold transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Void Ledger BOM
                    </button>
                  )}
                  
                  <button
                    onClick={() => setIsPasting(!isPasting)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 border border-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition"
                  >
                    <FileCode className="h-3.5 w-3.5" /> {isPasting ? 'Return Viewer' : 'Open Paste Workspace'}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm font-semibold text-rose-500">Warning: No product active. Please select a catalog SKU first.</p>
            )}

            {/* ERROR AND SUCCESS FLUSH MESSAGES */}
            {uploadError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex gap-2 items-start">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5 animate-bounce" />
                <div>
                  <h5 className="font-bold">Compile Validation Error</h5>
                  <p className="mt-0.5">{uploadError}</p>
                </div>
              </div>
            )}

            {uploadSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs flex gap-2 items-center">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                <span className="font-semibold">Bill of Materials configuration successfully ledgered and registered!</span>
              </div>
            )}

            {/* FILE DROP ZONE UPLOADER WORKSPACE (Always available when BOM is empty OR when pasting is active) */}
            {(activeBom.length === 0 || isPasting) ? (
              <div className="space-y-5">
                
                {/* Visual guidance cards for SME uploads */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex gap-3">
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                      <GitFork className="h-5 w-5 text-indigo-650 text-indigo-600" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 leading-tight">Access Deep Sub Boms</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                        If a components SKU possesses its own active BOM tree config in system databases, the tree explorer maps it recursively automagically.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                      <Sparkles className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 leading-tight">Fulfill Missing Materials</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                        BOM items not initially listed in the active database catalog are labeled as virtual items. Register or fulfill stock in 1 click.
                      </p>
                    </div>
                  </div>
                </div>

                {isPasting ? (
                  <form onSubmit={handlePasteSubmit} className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-[11px] font-mono text-slate-500 font-bold">Raw JSON Clipboard Editor</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleLoadSampleSetup}
                          className="text-[10px] text-indigo-650 text-indigo-600 font-bold hover:underline"
                        >
                          Load Reference Nested Sample Code
                        </button>
                      </div>
                    </div>
                    <textarea 
                      rows={9}
                      value={rawJsonPaste}
                      onChange={e => setRawJsonPaste(e.target.value)}
                      placeholder='[ { "sku": "COMP-101", "name": "Glass Frame Piece", "quantity": 1, "subBom": [ { "sku": "RAW-01", "name": "Raw Steel", "quantity": 0.5 } ] } ]'
                      className="w-full p-3 font-mono text-[11px] bg-slate-900 text-emerald-450 text-slate-100 border rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-505"
                    />
                    <div className="flex justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => setIsPasting(false)}
                        className="px-3.5 py-1.5 border hover:bg-slate-50 rounded-lg text-xs text-slate-500 transition"
                      >
                        Abort Paste
                      </button>
                      <button
                        type="submit"
                        disabled={!rawJsonPaste}
                        className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs transition disabled:opacity-45"
                      >
                        Apply JSON Configuration
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    {/* Drag & Drop File Zone */}
                    <div 
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      className={`h-48 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-6 text-center transition ${
                        dragActive ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                      }`}
                    >
                      <UploadCloud className="h-10 w-10 text-slate-400 animate-pulse mb-2" />
                      <h4 className="text-xs font-extrabold text-slate-800 tracking-tight flex items-center gap-1 justify-center">
                        Upload BOM file (Drag-and-drop or Browse)
                      </h4>
                      <p className="text-[10px] text-slate-450 text-slate-400 mt-1 max-w-sm leading-normal">
                        Upload standard hierarchical raw `.json` file representing nested assemblies.
                      </p>
                      
                      <div className="mt-4 flex items-center gap-2">
                        <label className="cursor-pointer px-3.5 py-1.5 bg-white border border-slate-205 rounded-xl text-xs font-semibold hover:bg-slate-50 transition shadow-xs text-slate-700">
                          Select Local File
                          <input 
                            type="file"
                            accept=".json"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Clipboard sample card */}
                    <div className="mt-5 p-4 border border-indigo-100 bg-indigo-50/30 rounded-xl space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-indigo-850 text-indigo-750 font-bold uppercase tracking-wider block font-mono">Download Reference templates</span>
                        <button
                          onClick={handleCopyToClipboard}
                          className="text-[10px] text-indigo-650 hover:text-indigo-805 text-indigo-600 font-bold flex items-center gap-1 transition"
                        >
                          {copiedSku ? (
                            <>
                              <Check className="h-3 w-3" /> Copied code
                            </>
                          ) : (
                            <>
                              <Clipboard className="h-3 w-3" /> Copy sample JSON
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-[10px] text-indigo-905 text-slate-500 leading-relaxed font-sans">
                        Don't have a structured file at hand? Copy our pre-coded model structure representing an ultra-realistic security safe-door core (including nested vision panels, friction hold hinges and sub-BOM parts). You can modify it or paste it in the workspace folder.
                      </p>
                    </div>
                  </div>
                )}

              </div>
            ) : (
              
              /* RENDER ACTIVE RECURSIVE BOM DETAILS AND TREE VIEW */
              <div className="space-y-6">
                
                {/* Rolled Metrics Deck cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[9px] font-mono text-slate-450 uppercase font-bold tracking-wider">Engineering Rollup pricing</span>
                    <h5 className="text-xl font-sans font-extrabold text-slate-900 tracking-tight mt-1">
                      {settings.currency}{getRolledCost(activeBom).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </h5>
                    <p className="text-[9px] text-slate-400 mt-1 font-sans">Compare Flat Catalog price: {settings.currency}{activeProduct?.costPrice.toFixed(2)}</p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[9px] font-mono text-slate-450 uppercase font-bold tracking-wider">Recursive elements count</span>
                    <h5 className="text-xl font-sans font-extrabold text-slate-900 tracking-tight mt-1">
                      {getBOMTotalPartsCount(activeBom)} items
                    </h5>
                    <p className="text-[9px] text-slate-400 mt-1 font-sans">Including assemblies & materials</p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[9px] font-mono text-slate-450 uppercase font-bold tracking-wider">Feasibility readiness</span>
                    <h5 className="text-xl font-sans font-extrabold text-emerald-600 tracking-tight mt-1">
                      {simulationShortages.filter(s => s.shortfall > 0).length === 0 ? 'Ready' : `${simulationShortages.filter(s => s.shortfall > 0).length} Shortfalls`}
                    </h5>
                    <p className="text-[9px] text-slate-444 text-slate-400 mt-1 font-sans">For current simulated target</p>
                  </div>
                </div>

                {/* Tree Visual frame */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">Interactive Hierarchy Assembly Tree</h4>
                    <span className="text-[9px] text-slate-450 italic">Click on nodes with chevrons to toggle children fold layout</span>
                  </div>
                  
                  <div className="p-4 bg-slate-50/60 border border-slate-100 rounded-2xl max-h-[450px] overflow-y-auto space-y-2 pr-1" id="bom-assembly-tree">
                    {activeBom.map((item, idx) => 
                      renderTreeNode(item, `root-level-${idx}`)
                    )}
                  </div>
                </div>

                {/* BATCH PRODUCTION SIMULATOR CARD */}
                <div className="border border-indigo-100 rounded-2xl bg-indigo-50/20 p-5 space-y-4" id="bom-feasibility-simulation">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-indigo-50 pb-3 gap-3">
                    <div>
                      <h4 className="text-xs font-sans font-extrabold text-slate-800 flex items-center gap-1.5">
                        <ShoppingBag className="h-4.5 w-4.5 text-indigo-600" />
                        Batch Procurement & Feasibility Simulator
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 leading-normal">
                        Simulate manufacturing of a specific batch size to test material shortage.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-500 font-bold">Batch Target:</span>
                      <input 
                        type="number"
                        min={1}
                        value={simBatchSize}
                        onChange={e => setSimBatchSize(Math.max(1, Number(e.target.value)))}
                        className="w-16 p-1 bg-white border border-slate-205 focus:outline-none rounded-lg text-xs font-mono font-bold text-center text-slate-800"
                      />
                      <span className="text-[10px] text-slate-505 font-bold">units</span>
                    </div>
                  </div>

                  {simulationSuccessMsg && (
                    <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs rounded-lg flex items-center gap-2 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {simulationSuccessMsg}
                    </div>
                  )}

                  <div className="space-y-3.5">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left font-sans text-xs">
                        <thead>
                          <tr className="border-b border-indigo-50/80 text-[10px] font-mono text-slate-450 tracking-wider text-slate-400">
                            <th className="pb-2">Material / Part SKU</th>
                            <th className="pb-2 text-right">Rolled Required</th>
                            <th className="pb-2 text-right">On Hand Stock</th>
                            <th className="pb-2 text-right">Shortfall Delta</th>
                            <th className="pb-2 text-right">Status Checks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-indigo-50/30 text-slate-750">
                          {simulationShortages.slice(0, 8).map((mat) => {
                            const hasGap = mat.shortfall > 0;
                            return (
                              <tr key={mat.sku} className="hover:bg-indigo-50/10">
                                <td className="py-2.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-mono text-[10px] font-bold text-slate-700">{mat.sku}</span>
                                    <span className="text-[11px] text-slate-600 font-medium truncate max-w-[180px]" title={mat.name}>
                                      {mat.name}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-2.5 text-right font-mono font-semibold">{mat.requiredQty}</td>
                                <td className="py-2.5 text-right font-mono text-slate-500">{mat.onHand}</td>
                                <td className="py-2.5 text-right font-mono">
                                  {hasGap ? (
                                    <span className="text-rose-600 font-bold">-{mat.shortfall}</span>
                                  ) : (
                                    <span className="text-emerald-600 font-bold">0</span>
                                  )}
                                </td>
                                <td className="py-2.5 text-right">
                                  {mat.isNotInCatalog ? (
                                    <span className="text-[9px] font-mono font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full border border-amber-100">
                                      VIRTUAL SKU
                                    </span>
                                  ) : hasGap ? (
                                    <span className="text-[9px] font-mono font-semibold text-rose-650 bg-rose-50 px-1.5 py-0.5 rounded-full border border-rose-100 text-rose-600 animate-pulse">
                                      DEFICIT
                                    </span>
                                  ) : (
                                    <span className="text-[9px] font-mono font-medium text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-100">
                                      COVERED
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-t border-indigo-50/50 pt-3 gap-3">
                      <p className="text-[10px] text-slate-450 leading-normal text-slate-400">
                        * The simulator evaluates recursive items at all levels multi-factored by the draw batch count. 
                      </p>
                      
                      <div className="flex gap-2 text-xs">
                        {simulationShortages.some(s => s.isNotInCatalog) && (
                          <button
                            onClick={handleRegisterMissingSkus}
                            className="px-3 py-1.5 bg-amber-55 bg-amber-50 border border-amber-205 text-amber-700 hover:bg-amber-100 rounded-lg font-bold"
                          >
                            Add Missing SKUs to Catalog
                          </button>
                        )}
                        
                        {simulationShortages.some(s => s.shortfall > 0) ? (
                          <button
                            onClick={handlePurchaseShortfalls}
                            className="flex items-center gap-1 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition shadow-xs"
                          >
                            <Coins className="h-3.5 w-3.5" /> Purchase Deficit Delta Stock
                          </button>
                        ) : (
                          <div className="flex flex-col sm:flex-row items-center gap-2">
                            <span className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-150 px-2 py-1 rounded-lg font-mono font-bold flex items-center gap-1 shrink-0">
                              <Check className="h-3.5 w-3.5 text-emerald-600" /> READY FOR BUILD
                            </span>
                            {onAssembleProduct && (
                              <button
                                onClick={() => {
                                  if (!currentRole.permissions.includes('inventory:edit')) {
                                    alert('Access Denied: Your active role does not possess the inventory:edit permission token to execute production assemblies.');
                                    return;
                                  }
                                  const success = onAssembleProduct(selectedProductSku, simBatchSize);
                                  if (success) {
                                    setSimulationSuccessMsg(`Success! Successfully executed physical assembly run of ${simBatchSize} units for SKU ${selectedProductSku}. Component stocks deducted and finished stock credited.`);
                                    setTimeout(() => setSimulationSuccessMsg(null), 8000);
                                  }
                                }}
                                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-sans font-bold transition duration-150 shadow-sm text-xs animate-pulse"
                                id="btn-run-assembly"
                              >
                                <Play className="h-3 w-3 fill-current" /> Run Batch Assembly ({simBatchSize} units)
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  );
}
