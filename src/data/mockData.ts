/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, Invoice, StaffMember, Transaction, BusinessSettings } from '../types';

export const initialSettings: BusinessSettings = {
  companyName: "Kingsway Manufacturing Ltd",
  currency: "£",
  vatRate: 20, // 20% UK standard rate
  address: "Unit 12, Apex Business Park, London, EC1A 2DY",
  email: "finance@kingswaygroup.co.uk",
  phone: "+44 (0) 20 7946 0192"
};

export const initialProducts: Product[] = [
  {
    id: "prod-1",
    sku: "KWY-A100",
    name: "Architectural Safe-Door Core",
    category: "Hardware",
    description: "Anti-ligature, high-integrity reinforced security door assembly.",
    quantity: 45,
    reorderPoint: 15,
    costPrice: 420.00,
    sellingPrice: 850.00,
    supplier: "Hardened Steel Alloys Ltd"
  },
  {
    id: "prod-2",
    sku: "KWY-W500",
    name: "Double Glazed Safe-Vision Panel",
    category: "Hardware",
    description: "High-durability observation glass panel for mental health suites.",
    quantity: 8, // Below reorder point of 10
    reorderPoint: 10,
    costPrice: 185.00,
    sellingPrice: 390.00,
    supplier: "Pilkington Specialty Glass"
  },
  {
    id: "prod-3",
    sku: "KWY-H300",
    name: "Magnetic Lock System (A2)",
    category: "Electrical",
    description: "Heavy-duty electromagnetic lock with integrated status sensors.",
    quantity: 110,
    reorderPoint: 30,
    costPrice: 75.00,
    sellingPrice: 180.00,
    supplier: "ElectraLock Corp"
  },
  {
    id: "prod-4",
    sku: "KWY-S900",
    name: "Friction Hold Hinge Set",
    category: "Hardware",
    description: "Stainless steel multi-position safety damper hinge.",
    quantity: 64,
    reorderPoint: 20,
    costPrice: 32.50,
    sellingPrice: 72.00,
    supplier: "Apex Castings Ltd"
  },
  {
    id: "prod-5",
    sku: "KWY-E110",
    name: "Emergency Over-ride Controller",
    category: "Electrical",
    description: "Manual master override unit with physical key release triggers.",
    quantity: 3, // Below reorder point of 5
    reorderPoint: 5,
    costPrice: 290.00,
    sellingPrice: 650.00,
    supplier: "Invensys Control Labs"
  },
  {
    id: "prod-6",
    sku: "KWY-F720",
    name: "Intumescent Fire Seal (10m Roll)",
    category: "Consumables",
    description: "Expandable fire seal strip optimized for security assemblies.",
    quantity: 80,
    reorderPoint: 25,
    costPrice: 14.00,
    sellingPrice: 38.00,
    supplier: "SealTech UK"
  },
  {
    id: "prod-7",
    sku: "GLS-RAW-01",
    name: "Specialty Toughened Glass Section",
    category: "Hardware",
    description: "Raw tempered glass plate cut to observation specification.",
    quantity: 50,
    reorderPoint: 15,
    costPrice: 42.06,
    sellingPrice: 85.00,
    supplier: "Pilkington Specialty Glass"
  },
  {
    id: "prod-8",
    sku: "SLT-SIL-99",
    name: "High-Grade Silicone Sealant Tube",
    category: "Consumables",
    description: "All-weather silicone adhesive chemical sealant.",
    quantity: 120,
    reorderPoint: 30,
    costPrice: 8.50,
    sellingPrice: 20.00,
    supplier: "SealTech UK"
  },
  {
    id: "prod-9",
    sku: "SLN-COP-05",
    name: "Solenoid Copper Wire Coil",
    category: "Electrical",
    description: "Copper induction electromagnet actuator coil.",
    quantity: 70,
    reorderPoint: 20,
    costPrice: 15.00,
    sellingPrice: 35.00,
    supplier: "ElectraLock Corp"
  },
  {
    id: "prod-10",
    sku: "MAG-COR-22",
    name: "Permeable Iron Core Plate",
    category: "Electrical",
    description: "Soft electromagnetic iron active core mounting.",
    quantity: 45,
    reorderPoint: 15,
    costPrice: 22.00,
    sellingPrice: 45.00,
    supplier: "ElectraLock Corp"
  },
  {
    id: "prod-11",
    sku: "SST-BLT-12",
    name: "Stainless Steel Hinge Bolt M12",
    category: "Consumables",
    description: "Threaded high-tensile heavy mounting hinge bolt.",
    quantity: 500,
    reorderPoint: 100,
    costPrice: 1.50,
    sellingPrice: 4.00,
    supplier: "Apex Castings Ltd"
  },
  {
    id: "prod-12",
    sku: "DMP-FLS-02",
    name: "Friction Hold Viscous Damper Fluid",
    category: "Consumables",
    description: "High-viscosity heavy damping hydraulic active fluid compound.",
    quantity: 95,
    reorderPoint: 25,
    costPrice: 5.00,
    sellingPrice: 12.00,
    supplier: "Apex Castings Ltd"
  },
  {
    id: "prod-13",
    sku: "RLY-SIG-12",
    name: "12V Signal Switch Relay",
    category: "Electrical",
    description: "Low-voltage trigger heavy solenoid controller relay.",
    quantity: 38,
    reorderPoint: 10,
    costPrice: 45.00,
    sellingPrice: 95.00,
    supplier: "Invensys Control Labs"
  },
  {
    id: "prod-14",
    sku: "KEY-MTR-01",
    name: "Master Brass Override Key Lock",
    category: "Hardware",
    description: "Direct-action safety key lock cylinder master override.",
    quantity: 15,
    reorderPoint: 5,
    costPrice: 65.00,
    sellingPrice: 145.00,
    supplier: "Kingsway Lock Specialists"
  }
];

export const initialStaff: StaffMember[] = [
  { id: "em-1", name: "Rachel Greenwood", role: "Chief Operating Officer", department: "Operations", salary: 92000, joinDate: "2021-04-12", status: "Active" },
  { id: "em-2", name: "Marcus Broadus", role: "Head of Electrical Engineering", department: "Engineering", salary: 74000, joinDate: "2020-09-01", status: "Active" },
  { id: "em-3", name: "Fiona Sterling", role: "Senior Financial Advisor", department: "Finance", salary: 68000, joinDate: "2018-05-15", status: "Active" },
  { id: "em-4", name: "Arjun Mehta", role: "Supply Chain Manager", department: "Operations", salary: 56000, joinDate: "2022-11-20", status: "Active" },
  { id: "em-5", name: "Sophie Vance", role: "Sales Rep - Southern UK", department: "Sales", salary: 42000, joinDate: "2023-02-10", status: "Active" },
  { id: "em-6", name: "Thomas Sterling", role: "Quality Assurance Lead", department: "Engineering", salary: 48000, joinDate: "2021-08-14", status: "Active" },
  { id: "em-7", name: "Lisa Higgins", role: "Senior HR Specialist", department: "Administration", salary: 45000, joinDate: "2022-01-30", status: "Active" },
  { id: "em-8", name: "David Miller", role: "Production Line Supervisor", department: "Operations", salary: 38500, joinDate: "2019-10-05", status: "Active" }
];

// Note: To represent <150 people realistically, we define that these are sample roster lines,
// but our core overhead model handles the aggregate 112 employees globally by multiplying or applying aggregate numbers,
// while individual records allow simulating direct hire/fire events that impact monthly payroll.

export const initialInvoices: Invoice[] = [
  {
    id: "inv-1",
    invoiceNumber: "INV-2026-001",
    customerName: "NHS Property Services Ltd",
    customerEmail: "procurement@nhs.net",
    date: "2026-06-01",
    dueDate: "2026-07-01",
    items: [
      { productId: "prod-1", productName: "Architectural Safe-Door Core", quantity: 12, unitPrice: 850.00, amount: 10200.00 },
      { productId: "prod-2", productName: "Double Glazed Safe-Vision Panel", quantity: 6, unitPrice: 390.00, amount: 2340.00 }
    ],
    subtotal: 12540.00,
    taxRate: 0.20,
    taxAmount: 2508.00,
    total: 15048.00,
    status: "Sent",
    notes: "Special delivery packaging required."
  },
  {
    id: "inv-2",
    invoiceNumber: "INV-2026-002",
    customerName: "Balfour Beatty Construction",
    customerEmail: "billing@balfourbeatty.co.uk",
    date: "2026-05-15",
    dueDate: "2026-06-15",
    items: [
      { productId: "prod-1", productName: "Architectural Safe-Door Core", quantity: 20, unitPrice: 850.00, amount: 17000.00 },
      { productId: "prod-3", productName: "Magnetic Lock System (A2)", quantity: 20, unitPrice: 180.00, amount: 3600.00 },
      { productId: "prod-4", productName: "Friction Hold Hinge Set", quantity: 40, unitPrice: 72.00, amount: 2880.00 }
    ],
    subtotal: 23480.00,
    taxRate: 0.20,
    taxAmount: 4696.00,
    total: 28176.00,
    status: "Paid",
    notes: "PO-991219"
  },
  {
    id: "inv-3",
    invoiceNumber: "INV-2026-003",
    customerName: "SecureCare Facilities Management",
    customerEmail: "accounts@securecare.co.uk",
    date: "2026-04-20",
    dueDate: "2026-05-20",
    items: [
      { productId: "prod-5", productName: "Emergency Over-ride Controller", quantity: 5, unitPrice: 650.00, amount: 3250.00 },
      { productId: "prod-3", productName: "Magnetic Lock System (A2)", quantity: 15, unitPrice: 180.00, amount: 2700.00 }
    ],
    subtotal: 5950.00,
    taxRate: 0.20,
    taxAmount: 1190.00,
    total: 7140.00,
    status: "Overdue",
    notes: "Awaiting final site inspection sign-off."
  },
  {
    id: "inv-4",
    invoiceNumber: "INV-2026-004",
    customerName: "Derbyshire Mental Health Trust",
    customerEmail: "finance@derbyshire.nhs.uk",
    date: "2026-06-10",
    dueDate: "2026-07-10",
    items: [
      { productId: "prod-1", productName: "Architectural Safe-Door Core", quantity: 5, unitPrice: 850.00, amount: 4250.00 },
      { productId: "prod-2", productName: "Double Glazed Safe-Vision Panel", quantity: 5, unitPrice: 390.00, amount: 1950.00 },
      { productId: "prod-6", productName: "Intumescent Fire Seal (10m Roll)", quantity: 10, unitPrice: 38.00, amount: 380.00 }
    ],
    subtotal: 6580.00,
    taxRate: 0.20,
    taxAmount: 1316.00,
    total: 7896.00,
    status: "Sent"
  },
  {
    id: "inv-5",
    invoiceNumber: "INV-2026-005",
    customerName: "Kier Group Southern",
    customerEmail: "kier-billing@kier.co.uk",
    date: "2026-06-14",
    dueDate: "2026-07-14",
    items: [
      { productId: "prod-4", productName: "Friction Hold Hinge Set", quantity: 50, unitPrice: 72.00, amount: 3600.00 }
    ],
    subtotal: 3600.00,
    taxRate: 0.20,
    taxAmount: 720.00,
    total: 4320.00,
    status: "Draft"
  }
];

// Historical aggregate records to generate authentic financial statements.
// To reach ~£32.4m annual revenue, we model average monthly product sales of £2.7m.
// This allows rendering beautiful live charts on the Dashboard!
export interface MonthlyAggregate {
  month: string;
  revenue: number;
  cogs: number;
  payroll: number;
  overhead: number;
  netProfit: number;
}

export const initialMonthlyAggregates: MonthlyAggregate[] = [
  { month: "Jul 25", revenue: 2580000, cogs: 1161000, payroll: 520000, overhead: 310000, netProfit: 589000 },
  { month: "Aug 25", revenue: 2490000, cogs: 1120500, payroll: 520000, overhead: 312000, netProfit: 537500 },
  { month: "Sep 25", revenue: 2650000, cogs: 1192500, payroll: 520000, overhead: 315000, netProfit: 622500 },
  { month: "Oct 25", revenue: 2780000, cogs: 1251000, payroll: 530000, overhead: 320000, netProfit: 679000 },
  { month: "Nov 25", revenue: 2910000, cogs: 1309500, payroll: 530000, overhead: 322000, netProfit: 748500 },
  { month: "Dec 25", revenue: 2310000, cogs: 1039500, payroll: 530000, overhead: 325000, netProfit: 415500 },
  { month: "Jan 26", revenue: 2680000, cogs: 1206000, payroll: 540000, overhead: 330000, netProfit: 604000 },
  { month: "Feb 26", revenue: 2720000, cogs: 1224000, payroll: 540000, overhead: 328000, netProfit: 628000 },
  { month: "Mar 26", revenue: 2850000, cogs: 1282500, payroll: 540000, overhead: 332000, netProfit: 695500 },
  { month: "Apr 26", revenue: 2950000, cogs: 1327500, payroll: 550000, overhead: 335000, netProfit: 737500 },
  { month: "May 26", revenue: 3100000, cogs: 1395000, payroll: 550000, overhead: 340000, netProfit: 815000 },
  { month: "Jun 26", revenue: 3240000, cogs: 1458000, payroll: 555000, overhead: 342000, netProfit: 885000 }
];

export const initialTransactions: Transaction[] = [
  { id: "tx-1", date: "2026-06-15", type: "Credit", category: "Sales Revenue", description: "Payment for INV-2026-002: Balfour Beatty", amount: 28176.00 },
  { id: "tx-2", date: "2026-06-14", type: "Debit", category: "Cost of Goods Sold (COGS)", description: "Raw steel plate restock - supplier PO-8871", amount: 12450.00 },
  { id: "tx-3", date: "2026-06-12", type: "Debit", category: "Rent & Rates", description: "Monthly facility lease - Unit 12 Apex Park", amount: 15000.00 },
  { id: "tx-4", date: "2026-06-10", type: "Debit", category: "Utilities & Software", description: "ERP Cloud hosting and corporate utilities bill", amount: 4850.00 },
  { id: "tx-5", date: "2026-06-05", type: "Credit", category: "Sales Revenue", description: "Invoice deposit - Derbyshire Mental Health Trust", amount: 3500.00 },
  { id: "tx-6", date: "2026-05-28", type: "Debit", category: "Staff Payroll", description: "Aggregate May payroll (112 personnel lines)", amount: 550000.00 }
];
