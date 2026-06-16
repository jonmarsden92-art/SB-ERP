/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  quantity: number;
  reorderPoint: number;
  costPrice: number;
  sellingPrice: number;
  supplier: string;
}

export interface BomItem {
  sku: string;
  name: string;
  quantity: number;          // quantity of this item needed per 1 unit of parent
  category?: string;         // optional category when registering new SKUs
  costPrice?: number;        // optional cost price
  sellingPrice?: number;     // optional selling price
  supplier?: string;         // optional supplier
  subBom?: BomItem[];        // nested recursive sub-BOMs
}

export interface InvoiceLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export type InvoiceStatus = 'Draft' | 'Sent' | 'Paid' | 'Overdue' | 'Cancelled';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerEmail: string;
  date: string;
  dueDate: string;
  items: InvoiceLineItem[];
  subtotal: number;
  taxRate: number; // e.g., 0.20 for 20%
  taxAmount: number;
  total: number;
  status: InvoiceStatus;
  notes?: string;
}

export type Department = 'Operations' | 'Sales' | 'Engineering' | 'Finance' | 'Administration';

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  department: Department;
  salary: number; // Annual salary in £
  joinDate: string;
  status: 'Active' | 'On Leave' | 'Terminated';
}

export type TransactionCategory = 
  | 'Sales Revenue' 
  | 'Cost of Goods Sold (COGS)' 
  | 'Staff Payroll' 
  | 'Rent & Rates' 
  | 'Utilities & Software' 
  | 'Marketing & Sales' 
  | 'Tax Paid';

export interface Transaction {
  id: string;
  date: string;
  type: 'Credit' | 'Debit';
  category: TransactionCategory;
  description: string;
  amount: number;
}

export interface BusinessSettings {
  companyName: string;
  currency: string;
  vatRate: number; // e.g., 20
  address: string;
  email: string;
  phone: string;
}
