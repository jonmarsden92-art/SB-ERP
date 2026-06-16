/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BomItem } from '../types';

export const initialBoms: Record<string, BomItem[]> = {
  "KWY-A100": [ // Architectural Safe-Door Core
    {
      sku: "KWY-W500", // Double Glazed Safe-Vision Panel (Sub-BOM product in catalog!)
      name: "Double Glazed Safe-Vision Panel",
      quantity: 1,
      subBom: [
        {
          sku: "GLS-RAW-01",
          name: "Specialty Toughened Glass Section",
          quantity: 2,
          costPrice: 42.00,
          sellingPrice: 85.00,
          category: "Hardware",
          supplier: "Pilkington Specialty Glass"
        },
        {
          sku: "SLT-SIL-99",
          name: "High-Grade Silicone Sealant Tube",
          quantity: 1,
          costPrice: 8.50,
          sellingPrice: 20.00,
          category: "Consumables",
          supplier: "SealTech UK"
        }
      ]
    },
    {
      sku: "KWY-H300", // Magnetic Lock System (A2) (Sub-BOM product in catalog!)
      name: "Magnetic Lock System (A2)",
      quantity: 1,
      subBom: [
        {
          sku: "SLN-COP-05",
          name: "Solenoid Copper Wire Coil",
          quantity: 2,
          costPrice: 15.00,
          sellingPrice: 35.00,
          category: "Electrical",
          supplier: "ElectraLock Corp"
        },
        {
          sku: "MAG-COR-22",
          name: "Permeable Iron Core Plate",
          quantity: 1,
          costPrice: 22.00,
          sellingPrice: 45.00,
          category: "Electrical",
          supplier: "ElectraLock Corp"
        }
      ]
    },
    {
      sku: "KWY-S900", // Friction Hold Hinge Set (Sub-BOM product in catalog!)
      name: "Friction Hold Hinge Set",
      quantity: 2,
      subBom: [
        {
          sku: "SST-BLT-12",
          name: "Stainless Steel Hinge Bolt M12",
          quantity: 4,
          costPrice: 1.50,
          sellingPrice: 4.00,
          category: "Consumables",
          supplier: "Apex Castings Ltd"
        },
        {
          sku: "DMP-FLS-02",
          name: "Friction Hold Viscous Damper Fluid",
          quantity: 1,
          costPrice: 5.00,
          sellingPrice: 12.00,
          category: "Consumables",
          supplier: "Apex Castings Ltd"
        }
      ]
    },
    {
      sku: "KWY-F720", // Intumescent Fire Seal
      name: "Intumescent Fire Seal (10m Roll)",
      quantity: 0.5
    }
  ],
  "KWY-E110": [ // Emergency Over-ride Controller
    {
      sku: "RLY-SIG-12",
      name: "12V Signal Switch Relay",
      quantity: 2,
      costPrice: 45.00,
      category: "Electrical",
      supplier: "Invensys Control Labs"
    },
    {
      sku: "KEY-MTR-01",
      name: "Master Brass Override Key Lock",
      quantity: 1,
      costPrice: 65.00,
      category: "Hardware",
      supplier: "Kingsway Lock Specialists"
    }
  ]
};
