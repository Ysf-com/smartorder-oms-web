const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Master Data Katalog Produk OMS PT QA'OS Kreasi Indonesia
const PRODUCTS = [
  { code: 'KAOS', name: 'Kaos', grosir_min_qty: 12, is_active: true },
  { code: 'POLO', name: 'Kaos Polo', grosir_min_qty: 12, is_active: true },
  { code: 'TOPI', name: 'Topi', grosir_min_qty: 12, is_active: true },
  { code: 'TOTEBAG_VELCRO', name: 'Tote Bag Velcro', grosir_min_qty: 12, is_active: true },
  { code: 'TOTEBAG_ZIPPER', name: 'Tote Bag Zipper', grosir_min_qty: 12, is_active: true },
];

const normalizeSleeve = (sleeve) => {
  if (!sleeve) return 'NA';
  const s = String(sleeve).trim().toLowerCase();
  if (s === 'none' || s === 'na' || s === 'null') return 'NA';
  if (s === 'short' || s === 'short sleeve' || s === 'lengan pendek') return 'SHORT';
  if (s === 'long' || s === 'long sleeve' || s === 'lengan panjang') return 'LONG';
  return 'NA';
};

const PRINT_CONFIGS_BY_PRODUCT = {
  KAOS: [
    {
      code: 'A1',
      custom_method: 'SABLON',
      name: 'A1 — Depan saja (spesifik dada kiri/kanan)',
      front_area: 'LOGO_10X10',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A2',
      custom_method: 'SABLON',
      name: 'A2 — Depan (dada kiri/kanan) + Belakang (punggung) ukuran A4',
      front_area: 'LOGO_10X10',
      back_area: 'A4',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A3',
      custom_method: 'SABLON',
      name: 'A3 — Depan (dada kiri/kanan) + Belakang (punggung) ukuran A3',
      front_area: 'LOGO_10X10',
      back_area: 'A3',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A4',
      custom_method: 'SABLON',
      name: 'A4 — Depan saja (dada tengah ukuran 28x10 cm memanjang)',
      front_area: 'CHEST_28X10',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A5',
      custom_method: 'SABLON',
      name: 'A5 — Depan saja (dada tengah ukuran A4)',
      front_area: 'A4',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A6',
      custom_method: 'SABLON',
      name: 'A6 — Depan saja (dada tengah ukuran A3)',
      front_area: 'A3',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A7',
      custom_method: 'SABLON',
      name: 'A7 — Depan (dada tengah) + Belakang (punggung) ukuran A4',
      front_area: 'A4',
      back_area: 'A4',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A8',
      custom_method: 'SABLON',
      name: 'A8 — Depan (dada tengah ukuran A4) + Belakang (punggung) ukuran A3',
      front_area: 'A4',
      back_area: 'A3',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A9',
      custom_method: 'SABLON',
      name: 'A9 — Depan (dada tengah ukuran A3) + Belakang (punggung) ukuran A3',
      front_area: 'A3',
      back_area: 'A3',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'CUSTOM',
      custom_method: 'SABLON',
      name: 'posisi kustom lainnya',
      front_area: 'CUSTOM',
      back_area: 'CUSTOM',
      is_custom_price: true,
      is_active: true,
    },
  ],
  POLO: [
    {
      code: 'A1',
      custom_method: 'SABLON',
      name: 'A1 — Depan saja (spesifik dada kiri/kanan)',
      front_area: 'LOGO_10X10',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A2',
      custom_method: 'SABLON',
      name: 'A2 — Depan (dada kiri/kanan) + Belakang (punggung) ukuran A4',
      front_area: 'LOGO_10X10',
      back_area: 'A4',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A3',
      custom_method: 'SABLON',
      name: 'A3 — Depan (dada kiri/kanan) + Belakang (punggung) ukuran A3',
      front_area: 'LOGO_10X10',
      back_area: 'A3',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A4',
      custom_method: 'SABLON',
      name: 'A4 — Depan saja (dada tengah ukuran 28x10 cm memanjang)',
      front_area: 'CHEST_28X10',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A5',
      custom_method: 'SABLON',
      name: 'A5 — Depan saja (dada tengah ukuran A4)',
      front_area: 'A4',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A6',
      custom_method: 'SABLON',
      name: 'A6 — Depan saja (dada tengah ukuran A3)',
      front_area: 'A3',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A7',
      custom_method: 'SABLON',
      name: 'A7 — Depan (dada tengah) + Belakang (punggung) ukuran A4',
      front_area: 'A4',
      back_area: 'A4',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A8',
      custom_method: 'SABLON',
      name: 'A8 — Depan (dada tengah ukuran A4) + Belakang (punggung) ukuran A3',
      front_area: 'A4',
      back_area: 'A3',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A9',
      custom_method: 'SABLON',
      name: 'A9 — Depan (dada tengah ukuran A3) + Belakang (punggung) ukuran A3',
      front_area: 'A3',
      back_area: 'A3',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'BORDIR_1T',
      custom_method: 'BORDIR',
      name: 'Bordir 1 Titik',
      front_area: 'LOGO_10X10',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'BORDIR_2T',
      custom_method: 'BORDIR',
      name: 'Bordir 2 Titik',
      front_area: 'LOGO_10X10',
      back_area: 'LOGO_10X10',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'CUSTOM',
      custom_method: 'BORDIR',
      name: 'posisi kustom lainnya',
      front_area: 'CUSTOM',
      back_area: 'CUSTOM',
      is_custom_price: true,
      is_active: true,
    },
  ],
  TOPI: [
    {
      code: '1T',
      custom_method: 'SABLON',
      name: '1T (1 Titik, hanya di Topi)',
      front_area: null,
      back_area: null,
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '2T',
      custom_method: 'SABLON',
      name: '2T (2 Titik, hanya di Topi)',
      front_area: null,
      back_area: null,
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '3T',
      custom_method: 'SABLON',
      name: '3T (3 Titik, hanya di Topi)',
      front_area: null,
      back_area: null,
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'BORDIR_1T',
      custom_method: 'BORDIR',
      name: 'Bordir 1 Titik (Topi)',
      front_area: null,
      back_area: null,
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'CUSTOM',
      custom_method: 'BORDIR',
      name: 'posisi kustom lainnya',
      front_area: null,
      back_area: null,
      is_custom_price: true,
      is_active: true,
    },
  ],
  TOTEBAG_VELCRO: [
    {
      code: '1S 10X10',
      custom_method: 'SABLON',
      name: '1S 10x10 (1 Sisi 10x10, hanya di Tote Bag)',
      front_area: 'LOGO_10X10',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '1S 25X20',
      custom_method: 'SABLON',
      name: '1S 25x20 (1 Sisi 25x20, hanya di Tote Bag)',
      front_area: 'AREA_25X20',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '1S 25X35',
      custom_method: 'SABLON',
      name: '1S 25x35 (1 Sisi 25x35, hanya di Tote Bag)',
      front_area: 'AREA_25X35',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '2S 10X10',
      custom_method: 'SABLON',
      name: '2S 10x10 (2 Sisi 10x10, hanya di Tote Bag)',
      front_area: 'LOGO_10X10',
      back_area: 'LOGO_10X10',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '2S 25X20',
      custom_method: 'SABLON',
      name: '2S 25x20 (2 Sisi 25x20, hanya di Tote Bag)',
      front_area: 'AREA_25X20',
      back_area: 'AREA_25X20',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '2S 25X35',
      custom_method: 'SABLON',
      name: '2S 25x35 (2 Sisi 25x35, hanya di Tote Bag)',
      front_area: 'AREA_25X35',
      back_area: 'AREA_25X35',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'CUSTOM',
      custom_method: 'SABLON',
      name: 'posisi kustom lainnya',
      front_area: 'CUSTOM',
      back_area: 'CUSTOM',
      is_custom_price: true,
      is_active: true,
    },
  ],
  TOTEBAG_ZIPPER: [
    {
      code: '1S 10X10',
      custom_method: 'SABLON',
      name: '1S 10x10 (1 Sisi 10x10, hanya di Tote Bag)',
      front_area: 'LOGO_10X10',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '1S 25X20',
      custom_method: 'SABLON',
      name: '1S 25x20 (1 Sisi 25x20, hanya di Tote Bag)',
      front_area: 'AREA_25X20',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '1S 25X35',
      custom_method: 'SABLON',
      name: '1S 25x35 (1 Sisi 25x35, hanya di Tote Bag)',
      front_area: 'AREA_25X35',
      back_area: 'NONE',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '2S 10X10',
      custom_method: 'SABLON',
      name: '2S 10x10 (2 Sisi 10x10, hanya di Tote Bag)',
      front_area: 'LOGO_10X10',
      back_area: 'LOGO_10X10',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '2S 25X20',
      custom_method: 'SABLON',
      name: '2S 25x20 (2 Sisi 25x20, hanya di Tote Bag)',
      front_area: 'AREA_25X20',
      back_area: 'AREA_25X20',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '2S 25X35',
      custom_method: 'SABLON',
      name: '2S 25x35 (2 Sisi 25x35, hanya di Tote Bag)',
      front_area: 'AREA_25X35',
      back_area: 'AREA_25X35',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'CUSTOM',
      custom_method: 'SABLON',
      name: 'posisi kustom lainnya',
      front_area: 'CUSTOM',
      back_area: 'CUSTOM',
      is_custom_price: true,
      is_active: true,
    },
  ],
};

// 36 warna resmi Master Data Katalog Produk OMS PT QA'OS
const PRODUCT_COLORS = [
  { catalog_number: 1, name: 'Abu Tua', hex_code: '#5A5F65', is_active: true },
  { catalog_number: 2, name: 'Merah Maron', hex_code: '#6E161E', is_active: true },
  { catalog_number: 3, name: 'Putih Bersih', hex_code: '#FFFFFF', is_active: true },
  { catalog_number: 4, name: 'Hitam Solid', hex_code: '#111111', is_active: true },
  { catalog_number: 5, name: 'Mustard', hex_code: '#E1AD01', is_active: true },
  { catalog_number: 6, name: 'Navy Tua', hex_code: '#1B2A4A', is_active: true },
  { catalog_number: 7, name: 'Hijau Army', hex_code: '#4B5320', is_active: true },
  { catalog_number: 8, name: 'Merah Solid', hex_code: '#D92B2B', is_active: true },
  { catalog_number: 9, name: 'Abu Misty M71', hex_code: '#B8BDC2', is_active: true },
  { catalog_number: 10, name: 'Biru Turkish', hex_code: '#0099B8', is_active: true },
  { catalog_number: 11, name: 'Biru Benhur', hex_code: '#1E5AA8', is_active: true },
  { catalog_number: 12, name: 'Hijau Botol', hex_code: '#14452F', is_active: true },
  { catalog_number: 13, name: 'Orange', hex_code: '#F37021', is_active: true },
  { catalog_number: 14, name: 'Pink Baby', hex_code: '#F8BBD0', is_active: true },
  { catalog_number: 15, name: 'Kuning Kenari', hex_code: '#F4D03F', is_active: true },
  { catalog_number: 16, name: 'Coklat Tua', hex_code: '#4E342E', is_active: true },
  { catalog_number: 17, name: 'Biru Baby', hex_code: '#87CEEB', is_active: true },
  { catalog_number: 18, name: 'Hijau Tosca', hex_code: '#2EC4B6', is_active: true },
  { catalog_number: 19, name: 'Cream', hex_code: '#F5E6CC', is_active: true },
  { catalog_number: 20, name: 'Pink Fanta', hex_code: '#E91E63', is_active: true },
  { catalog_number: 21, name: 'Ungu Lilac', hex_code: '#C8A2C8', is_active: true },
  { catalog_number: 22, name: 'Teracota', hex_code: '#C85A32', is_active: true },
  { catalog_number: 23, name: 'Dusty Pink', hex_code: '#D8A7B1', is_active: true },
  { catalog_number: 24, name: 'Hijau Neon', hex_code: '#AACC00', is_active: true },
  { catalog_number: 25, name: 'Ungu Violet', hex_code: '#7F00FF', is_active: true },
  { catalog_number: 26, name: 'Khaki', hex_code: '#C3B091', is_active: true },
  { catalog_number: 27, name: 'Sage Green', hex_code: '#9CAF88', is_active: true },
  { catalog_number: 28, name: 'Steel Blue', hex_code: '#4682B4', is_active: true },
  { catalog_number: 29, name: 'Salem', hex_code: '#FA8072', is_active: true },
  { catalog_number: 30, name: 'Classic Blue', hex_code: '#0F4C81', is_active: true },
  { catalog_number: 31, name: 'Mint', hex_code: '#98FF98', is_active: true },
  { catalog_number: 32, name: 'Caramel', hex_code: '#C68E17', is_active: true },
  { catalog_number: 33, name: 'Pale Yellow', hex_code: '#FFFACD', is_active: true },
  { catalog_number: 34, name: 'Forest Green', hex_code: '#228B22', is_active: true },
  { catalog_number: 35, name: 'Light Gray', hex_code: '#D3D3D3', is_active: true },
  { catalog_number: 36, name: 'Hijau Fuji', hex_code: '#2E7D32', is_active: true },
];

const SIZE_SURCHARGES = [
  { size_code: 'XS', sort_order: 1, surcharge: '0.00' },
  { size_code: 'S', sort_order: 2, surcharge: '0.00' },
  { size_code: 'M', sort_order: 3, surcharge: '0.00' },
  { size_code: 'L', sort_order: 4, surcharge: '0.00' },
  { size_code: 'XL', sort_order: 5, surcharge: '0.00' },
  { size_code: '2XL', sort_order: 6, surcharge: '5000.00' },
  { size_code: '3XL', sort_order: 7, surcharge: '10000.00' },
  { size_code: '4XL', sort_order: 8, surcharge: '15000.00' },
  { size_code: '5XL', sort_order: 9, surcharge: '20000.00' },
  { size_code: 'All Size', sort_order: 10, surcharge: '0.00' },
  { size_code: '25x35 cm', sort_order: 11, surcharge: '0.00' },
  { size_code: '30x35 cm', sort_order: 12, surcharge: '0.00' },
  { size_code: '30x40 cm', sort_order: 13, surcharge: '0.00' },
  { size_code: '35x40 cm', sort_order: 14, surcharge: '0.00' },
];

// Generate every valid combination across products, print configs, materials, sleeves, sizes & tiers
function buildPriceRuleTemplates() {
  const rules = [];
  const addRule = (
    productCode,
    printCode,
    material_code,
    sleeve_type,
    size_code,
    price_tier,
    unit_price
  ) => {
    rules.push({
      productCode,
      printCode,
      material_code,
      sleeve_type,
      size_code,
      price_tier,
      unit_price: Number(unit_price).toFixed(2),
    });
  };

  const tiers = ['GROSIR', 'SATUAN'];
  const adultSizes = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
  const poloSizes = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
  const toteSizes = ['25x35 cm', '30x35 cm', '30x40 cm', '35x40 cm'];

  const kaosPrintCodes = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9'];
  const poloSablonCodes = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9'];
  const poloBordirCodes = ['BORDIR_1T', 'BORDIR_2T'];
  const totePrintCodes = ['1S 10X10', '1S 25X20', '1S 25X35', '2S 10X10', '2S 25X20', '2S 25X35'];

  // Print add-ons (IDR) mapped to A1..A9
  const printAddonByCode = {
    A1: 5000,
    A2: 11000,
    A3: 15000,
    A4: 9000,
    A5: 10000,
    A6: 14000,
    A7: 16000,
    A8: 20000,
    A9: 24000,
  };

  // 1. KAOS — Cotton Combed 30s (SHORT & LONG) & Cotton Combed 24s (SHORT)
  for (const tier of tiers) {
    const tierOffset = tier === 'SATUAN' ? 14000 : 0;

    for (const sleeve of ['SHORT', 'LONG']) {
      const sleeveAddon = sleeve === 'LONG' ? 9000 : 0;
      for (const pCode of kaosPrintCodes) {
        const basePrice = 45000 + printAddonByCode[pCode] + sleeveAddon + tierOffset;
        for (const sz of adultSizes) {
          addRule('KAOS', pCode, 'Cotton Combed 30s', sleeve, sz, tier, basePrice);
        }
      }
    }

    for (const pCode of kaosPrintCodes) {
      const basePrice = 53000 + printAddonByCode[pCode] + tierOffset;
      for (const sz of adultSizes) {
        addRule('KAOS', pCode, 'Cotton Combed 24s', 'SHORT', sz, tier, basePrice);
      }
    }
  }

  // 2. POLO — Lacoste Cotton Pique & Polyester (SHORT & LONG, Sablon A1..A9 & Bordir 1T/2T)
  for (const tier of tiers) {
    const tierOffset = tier === 'SATUAN' ? 15000 : 0;

    for (const sleeve of ['SHORT', 'LONG']) {
      const sleeveAddon = sleeve === 'LONG' ? 10000 : 0;

      // Lacoste Cotton Pique — Bordir
      for (const bCode of poloBordirCodes) {
        const bordirAddon = bCode === 'BORDIR_2T' ? 26000 : 0;
        const basePrice = 99000 + bordirAddon + sleeveAddon + tierOffset;
        for (const sz of poloSizes) {
          addRule('POLO', bCode, 'Lacoste Cotton Pique', sleeve, sz, tier, basePrice);
        }
      }

      // Lacoste Cotton Pique — Sablon A1..A9
      for (const pCode of poloSablonCodes) {
        const basePrice = 89000 + printAddonByCode[pCode] + sleeveAddon + tierOffset;
        for (const sz of poloSizes) {
          addRule('POLO', pCode, 'Lacoste Cotton Pique', sleeve, sz, tier, basePrice);
        }
      }

      // Polyester — Bordir
      for (const bCode of poloBordirCodes) {
        const bordirAddon = bCode === 'BORDIR_2T' ? 22000 : 0;
        const basePrice = 64000 + bordirAddon + sleeveAddon + tierOffset;
        for (const sz of poloSizes) {
          addRule('POLO', bCode, 'Polyester', sleeve, sz, tier, basePrice);
        }
      }

      // Polyester — Sablon A1..A9
      for (const pCode of poloSablonCodes) {
        const basePrice = 56000 + printAddonByCode[pCode] + sleeveAddon + tierOffset;
        for (const sz of poloSizes) {
          addRule('POLO', pCode, 'Polyester', sleeve, sz, tier, basePrice);
        }
      }
    }
  }

  // 3. TOPI — Bahan Topi Baseball (NA, All Size, Sablon 1T/2T/3T & Bordir 1T)
  const topiPrices = {
    '1T': 39000,
    '2T': 44000,
    '3T': 49000,
    BORDIR_1T: 54000,
  };
  for (const tier of tiers) {
    const tierOffset = tier === 'SATUAN' ? 10000 : 0;
    for (const [tCode, price] of Object.entries(topiPrices)) {
      addRule('TOPI', tCode, 'Bahan Topi Baseball', 'NA', 'All Size', tier, price + tierOffset);
    }
  }

  // 4. TOTEBAG_VELCRO & TOTEBAG_ZIPPER — Kanvas (NA, all sizes & print configs)
  const toteSizeBase = {
    '25x35 cm': 22000,
    '30x35 cm': 23000,
    '30x40 cm': 24000,
    '35x40 cm': 26000,
  };
  const totePrintAddon = {
    '1S 10X10': 5000,
    '1S 25X20': 8000,
    '1S 25X35': 11000,
    '2S 10X10': 10000,
    '2S 25X20': 15000,
    '2S 25X35': 20000,
  };

  for (const prodCode of ['TOTEBAG_VELCRO', 'TOTEBAG_ZIPPER']) {
    const zipperOffset = prodCode === 'TOTEBAG_ZIPPER' ? 6000 : 0;
    for (const tier of tiers) {
      const tierOffset = tier === 'SATUAN' ? 7000 : 0;
      for (const sz of toteSizes) {
        for (const pCode of totePrintCodes) {
          const price = toteSizeBase[sz] + totePrintAddon[pCode] + zipperOffset + tierOffset;
          addRule(prodCode, pCode, 'Kanvas', 'NA', sz, tier, price);
        }
      }
    }
  }

  return rules;
}

const PRICE_RULE_TEMPLATES = buildPriceRuleTemplates();

async function seedAdminUser(client) {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@qaoskreasi.id';
  const username = process.env.SEED_ADMIN_USERNAME || "Admin QA'OS";
  const plainPassword = process.env.SEED_ADMIN_PASSWORD || 'QaosAdmin#2026';
  const passwordHash = await bcrypt.hash(plainPassword, 10);

  await client.query(
    `
    INSERT INTO users (username, email, password_hash, is_active, created_at)
    VALUES ($1, $2, $3, true, '2026-11-01T09:00:00+07:00')
    ON CONFLICT (email) DO UPDATE
      SET username = EXCLUDED.username,
          is_active = EXCLUDED.is_active
    `,
    [username, email, passwordHash]
  );
}

async function seedProductsAndConfigs(client) {
  const productIdByCode = new Map();
  const printConfigIdByKey = new Map();

  for (const prod of PRODUCTS) {
    const res = await client.query(
      `
      INSERT INTO products (code, name, grosir_min_qty, is_active)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (code) DO UPDATE
        SET name = EXCLUDED.name,
            grosir_min_qty = EXCLUDED.grosir_min_qty,
            is_active = EXCLUDED.is_active
      RETURNING id
      `,
      [prod.code, prod.name, prod.grosir_min_qty, prod.is_active]
    );

    const productId = res.rows[0].id;
    productIdByCode.set(prod.code, productId);

    const configs = PRINT_CONFIGS_BY_PRODUCT[prod.code] || [];
    for (const cfg of configs) {
      const cfgRes = await client.query(
        `
        INSERT INTO product_print_configs (
          product_id, code, custom_method, name, front_area, back_area, is_custom_price, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (product_id, code) DO UPDATE
          SET custom_method = EXCLUDED.custom_method,
              name = EXCLUDED.name,
              front_area = EXCLUDED.front_area,
              back_area = EXCLUDED.back_area,
              is_custom_price = EXCLUDED.is_custom_price,
              is_active = EXCLUDED.is_active
        RETURNING id
        `,
        [
          productId,
          cfg.code,
          cfg.custom_method,
          cfg.name,
          cfg.front_area,
          cfg.back_area,
          cfg.is_custom_price,
          cfg.is_active,
        ]
      );

      printConfigIdByKey.set(`${prod.code}:${cfg.code}`, cfgRes.rows[0].id);
    }
  }

  return { productIdByCode, printConfigIdByKey };
}

async function seedColorsAndSizes(client) {
  const colorIdByCatalogNumber = new Map();

  for (const color of PRODUCT_COLORS) {
    const res = await client.query(
      `
      INSERT INTO product_colors (catalog_number, name, hex_code, is_active)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (catalog_number) DO UPDATE
        SET name = EXCLUDED.name,
            hex_code = EXCLUDED.hex_code,
            is_active = EXCLUDED.is_active
      RETURNING id
      `,
      [color.catalog_number, color.name, color.hex_code, color.is_active]
    );
    colorIdByCatalogNumber.set(color.catalog_number, res.rows[0].id);
  }

  for (const sz of SIZE_SURCHARGES) {
    await client.query(
      `
      INSERT INTO size_surcharges (size_code, sort_order, surcharge)
      VALUES ($1, $2, $3)
      ON CONFLICT (size_code) DO UPDATE
        SET sort_order = EXCLUDED.sort_order,
            surcharge = EXCLUDED.surcharge
      `,
      [sz.size_code, sz.sort_order, sz.surcharge]
    );
  }

  return colorIdByCatalogNumber;
}

async function seedPriceRules(client, productIdByCode, printConfigIdByKey) {
  for (const rule of PRICE_RULE_TEMPLATES) {
    const productId = productIdByCode.get(rule.productCode);
    const printConfigId = printConfigIdByKey.get(`${rule.productCode}:${rule.printCode}`);
    const sleeveType = normalizeSleeve(rule.sleeve_type);

    const existing = await client.query(
      `
      SELECT id FROM product_price_rules
      WHERE product_id = $1
        AND print_config_id IS NOT DISTINCT FROM $2
        AND material_code = $3
        AND sleeve_type = $4
        AND size_code = $5
        AND price_tier = $6
      LIMIT 1
      `,
      [
        productId,
        printConfigId,
        rule.material_code,
        sleeveType,
        rule.size_code,
        rule.price_tier,
      ]
    );

    if (existing.rows.length > 0) {
      await client.query(
        `UPDATE product_price_rules SET unit_price = $1 WHERE id = $2`,
        [rule.unit_price, existing.rows[0].id]
      );
    } else {
      await client.query(
        `
        INSERT INTO product_price_rules (
          product_id, print_config_id, material_code, sleeve_type, size_code, price_tier, unit_price
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
          productId,
          printConfigId,
          rule.material_code,
          sleeveType,
          rule.size_code,
          rule.price_tier,
          rule.unit_price,
        ]
      );
    }
  }
}

async function seedSampleOrders(client, productIdByCode, printConfigIdByKey, colorIdByCatalogNumber) {
  const sampleOrders = [
    {
      order_code: 'QAOS-202611-001',
      status: 'IN_PRODUCTION',
      customer_name: 'Yudha',
      customer_phone: '081213141516',
      customer_institution: 'PT Indokoin Semesta',
      shipping_address: 'Sequis Tower Lt. 7, Jl. Jend. Sudirman Kav. 71, Jakarta Selatan',
      raw_whatsapp_chat:
        'Customer: siang min mau nanya klo bikin kaos lengan pendek warna navy tua 30 pcs sablon A2 gimana?',
      ai_extracted_json: {
        customer_info: {
          customer_name: 'Yudha',
          customer_phone: '081213141516',
          customer_institution: 'PT Indokoin Semesta',
        },
        items: [
          {
            product_code: 'KAOS',
            print_config_code: 'A2',
            color_catalog_number: 6,
            material: 'Cotton Combed 30s',
            sleeve_type: 'SHORT',
            sizes: { M: 30 },
          },
        ],
      },
      ai_predicted_days: 7,
      order_date: '2026-11-20',
      deadline_date: '2026-11-27',
      dp_amount: '840000.00',
      final_payment_due_date: '2026-11-26',
      subtotal: '1680000.00',
      discount_amount: '0.00',
      shipping_cost: '0.00',
      total_amount: '1680000.00',
      notes: 'Pesanan grosir Kaos Cotton Combed 30s ukuran M sablon A2',
      created_at: '2026-11-20T10:15:00+07:00',
      updated_at: '2026-11-21T14:30:00+07:00',
      items: [
        {
          productCode: 'KAOS',
          printCode: 'A2',
          colorCatalogNumber: 6,
          material: 'Cotton Combed 30s',
          sleeve_type: 'SHORT',
          is_grosir_applied: true,
          base_unit_price: '56000.00',
          size_breakdown: {
            M: { qty: 30, surcharge: 0 },
          },
          total_qty: 30,
          line_total: '1680000.00',
          custom_print_notes: null,
          design_mockup_url: 'https://storage.qaos.id/mockups/qaos-202611-001-kaos.png',
          production_notes: 'Sablon A2 sesuai katalog',
        },
      ],
      payments: [
        {
          payment_stage: 'DP',
          amount: '840000.00',
          payment_method: 'Transfer BCA',
          proof_image_url: 'https://storage.qaos.id/payments/qaos-202611-001-dp.jpg',
          status: 'VERIFIED',
          rejection_reason: null,
          paid_at: '2026-11-20T13:45:00+07:00',
        },
      ],
      documents: [
        {
          doc_type: 'QUOTATION',
          doc_number: 'QUO/QAOS/202611/001',
          generated_at: '2026-11-20T11:00:00+07:00',
        },
        {
          doc_type: 'INVOICE_DP',
          doc_number: 'INV-DP/QAOS/202611/001',
          generated_at: '2026-11-20T14:00:00+07:00',
        },
      ],
      statusLogs: [
        {
          from_status: null,
          to_status: 'DRAFT',
          notes: 'Draft pesanan dibuat dari ekstraksi percakapan WhatsApp',
          created_at: '2026-11-20T10:15:00+07:00',
        },
        {
          from_status: 'DRAFT',
          to_status: 'WAITING_DP',
          notes: 'Quotation disetujui pelanggan, menunggu pembayaran DP',
          created_at: '2026-11-20T11:10:00+07:00',
        },
        {
          from_status: 'WAITING_DP',
          to_status: 'IN_PRODUCTION',
          notes: 'DP terverifikasi, pesanan masuk antrean produksi',
          created_at: '2026-11-20T14:05:00+07:00',
        },
      ],
    },
  ];

  for (const ord of sampleOrders) {
    const existingOrder = await client.query(
      `SELECT id FROM orders WHERE order_code = $1 LIMIT 1`,
      [ord.order_code]
    );

    let orderId;
    if (existingOrder.rows.length > 0) {
      orderId = existingOrder.rows[0].id;
      await client.query(
        `
        UPDATE orders
        SET status = $1,
            customer_name = $2,
            customer_phone = $3,
            customer_institution = $4,
            shipping_address = $5,
            raw_whatsapp_chat = $6,
            ai_extracted_json = $7::jsonb,
            ai_predicted_days = $8,
            order_date = $9,
            deadline_date = $10,
            dp_amount = $11,
            final_payment_due_date = $12,
            subtotal = $13,
            discount_amount = $14,
            shipping_cost = $15,
            total_amount = $16,
            notes = $17,
            updated_at = $18
        WHERE id = $19
        `,
        [
          ord.status,
          ord.customer_name,
          ord.customer_phone,
          ord.customer_institution,
          ord.shipping_address,
          ord.raw_whatsapp_chat,
          JSON.stringify(ord.ai_extracted_json),
          ord.ai_predicted_days,
          ord.order_date,
          ord.deadline_date,
          ord.dp_amount,
          ord.final_payment_due_date,
          ord.subtotal,
          ord.discount_amount,
          ord.shipping_cost,
          ord.total_amount,
          ord.notes,
          ord.updated_at,
          orderId,
        ]
      );

      await client.query(`DELETE FROM order_items WHERE order_id = $1`, [orderId]);
      await client.query(`DELETE FROM payments WHERE order_id = $1`, [orderId]);
      await client.query(`DELETE FROM order_documents WHERE order_id = $1`, [orderId]);
      await client.query(`DELETE FROM order_status_logs WHERE order_id = $1`, [orderId]);
    } else {
      const insRes = await client.query(
        `
        INSERT INTO orders (
          order_code, status, customer_name, customer_phone, customer_institution,
          shipping_address, raw_whatsapp_chat, ai_extracted_json, ai_predicted_days,
          order_date, deadline_date, dp_amount, final_payment_due_date,
          subtotal, discount_amount, shipping_cost, total_amount, notes,
          created_at, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8::jsonb, $9,
          $10, $11, $12, $13,
          $14, $15, $16, $17, $18,
          $19, $20
        )
        RETURNING id
        `,
        [
          ord.order_code,
          ord.status,
          ord.customer_name,
          ord.customer_phone,
          ord.customer_institution,
          ord.shipping_address,
          ord.raw_whatsapp_chat,
          JSON.stringify(ord.ai_extracted_json),
          ord.ai_predicted_days,
          ord.order_date,
          ord.deadline_date,
          ord.dp_amount,
          ord.final_payment_due_date,
          ord.subtotal,
          ord.discount_amount,
          ord.shipping_cost,
          ord.total_amount,
          ord.notes,
          ord.created_at,
          ord.updated_at,
        ]
      );
      orderId = insRes.rows[0].id;
    }

    for (const item of ord.items) {
      const productId = productIdByCode.get(item.productCode);
      const printConfigId = printConfigIdByKey.get(`${item.productCode}:${item.printCode}`);
      const colorId = colorIdByCatalogNumber.get(item.colorCatalogNumber);
      const sleeveType = normalizeSleeve(item.sleeve_type);

      await client.query(
        `
        INSERT INTO order_items (
          order_id, product_id, print_config_id, color_id, material, sleeve_type,
          is_grosir_applied, base_unit_price, size_breakdown, total_qty, line_total,
          custom_print_notes, design_mockup_url, production_notes
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9::jsonb, $10, $11,
          $12, $13, $14
        )
        `,
        [
          orderId,
          productId,
          printConfigId,
          colorId,
          item.material,
          sleeveType,
          item.is_grosir_applied,
          item.base_unit_price,
          JSON.stringify(item.size_breakdown),
          item.total_qty,
          item.line_total,
          item.custom_print_notes,
          item.design_mockup_url,
          item.production_notes,
        ]
      );
    }

    for (const pay of ord.payments) {
      await client.query(
        `
        INSERT INTO payments (
          order_id, payment_stage, amount, payment_method,
          proof_image_url, status, rejection_reason, paid_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `,
        [
          orderId,
          pay.payment_stage,
          pay.amount,
          pay.payment_method,
          pay.proof_image_url,
          pay.status,
          pay.rejection_reason,
          pay.paid_at,
        ]
      );
    }

    for (const doc of ord.documents) {
      await client.query(
        `
        INSERT INTO order_documents (order_id, doc_type, doc_number, generated_at)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (doc_number) DO UPDATE
          SET order_id = EXCLUDED.order_id,
              doc_type = EXCLUDED.doc_type,
              generated_at = EXCLUDED.generated_at
        `,
        [orderId, doc.doc_type, doc.doc_number, doc.generated_at]
      );
    }

    for (const log of ord.statusLogs) {
      await client.query(
        `
        INSERT INTO order_status_logs (order_id, from_status, to_status, notes, created_at)
        VALUES ($1, $2, $3, $4, $5)
        `,
        [orderId, log.from_status, log.to_status, log.notes, log.created_at]
      );
    }
  }
}

async function runSeed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await seedAdminUser(client);
    const { productIdByCode, printConfigIdByKey } = await seedProductsAndConfigs(client);
    const colorIdByCatalogNumber = await seedColorsAndSizes(client);
    await seedPriceRules(client, productIdByCode, printConfigIdByKey);

    if (process.env.SEED_SAMPLE_ORDERS !== 'false') {
      await seedSampleOrders(client, productIdByCode, printConfigIdByKey, colorIdByCatalogNumber);
    }

    await client.query('COMMIT');
    console.log('Seed completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed, transaction rolled back:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed();