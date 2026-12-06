const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const SEED_STATE_PATH = path.resolve(__dirname, '../../.seed-state.json');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Master Data Katalog Produk OMS PT QA'OS Kreasi Indonesia (exact case-sensitive labels)
const PRODUCTS = [
  {
    code: 'KAOS',
    name: 'Kaos',
    description:
      'Bahan katun combed adem, menyerap keringat, dan cocok untuk berbagai teknik sablon.',
    starting_price: '50000.00',
    estimated_lead_days: 7,
    grosir_min_qty: 12,
    is_active: true,
  },
  {
    code: 'POLO',
    name: 'Kaos Polo',
    description:
      'Kaos polo berkerah bahan Lacoste Cotton Pique dan Polyester, cocok untuk sablon maupun bordir komputer.',
    starting_price: '61000.00',
    estimated_lead_days: 10,
    grosir_min_qty: 12,
    is_active: true,
  },
  {
    code: 'JERSEY',
    name: 'Jersey',
    description:
      'Jersey olahraga bahan Dryfit Grade A dan Embos Topo dengan penetapan harga kustom per desain.',
    starting_price: null,
    estimated_lead_days: 14,
    grosir_min_qty: 12,
    is_active: true,
  },
  {
    code: 'TOPI',
    name: 'Topi',
    description: 'Topi bahan Baseball All Size, mendukung sablon 1T–3T dan bordir komputer.',
    starting_price: '39000.00',
    estimated_lead_days: 7,
    grosir_min_qty: 12,
    is_active: true,
  },
  {
    code: 'TOTEBAG_VELCRO',
    name: 'Tote Bag Velcro',
    description:
      'Tote bag bahan Kanvas dengan penutup velcro dalam ukuran 25x35 cm hingga 35x40 cm.',
    starting_price: '27000.00',
    estimated_lead_days: 7,
    grosir_min_qty: 12,
    is_active: true,
  },
  {
    code: 'TOTEBAG_ZIPPER',
    name: 'Tote Bag Zipper',
    description:
      'Tote bag bahan Kanvas dengan penutup resleting (zipper) dalam ukuran 25x35 cm hingga 35x40 cm.',
    starting_price: '33000.00',
    estimated_lead_days: 7,
    grosir_min_qty: 12,
    is_active: true,
  },
];

const EXACT_SLEEVE_BY_LOWER = new Map(
  [
    'Short Sleeve',
    'Short Sleeve Anak',
    'Short Sleeve Oversize',
    'Short Sleeve Slimfit',
    'Long Sleeve',
    'Long Sleeve Anak',
    'Rib Long Sleeve',
    'Raglan',
    'None',
    'NA',
    'lainnya',
  ].map((label) => [label.toLowerCase(), label])
);

const normalizeSleeve = (sleeve) => {
  if (!sleeve) return 'None';
  const s = String(sleeve).trim().toLowerCase();
  if (s === 'none' || s === 'na' || s === 'null') return 'None';
  if (s === 'short' || s === 'lengan pendek') return 'Short Sleeve';
  if (s === 'long' || s === 'lengan panjang') return 'Long Sleeve';
  return EXACT_SLEEVE_BY_LOWER.get(s) || 'None';
};

const SHARED_SHIRT_SABLON_CONFIGS = [
  {
    code: 'A1',
    custom_method: 'Sablon DTF',
    print_details: 'Depan saja (spesifik dada kiri/kanan)',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A2',
    custom_method: 'Sablon DTF',
    print_details: 'Depan (dada kiri/kanan) + Belakang (punggung) ukuran A4',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A3',
    custom_method: 'Sablon DTF',
    print_details: 'Depan (dada kiri/kanan) + Belakang (punggung) ukuran A3',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A4',
    custom_method: 'Sablon DTF',
    print_details: 'Depan saja (dada tengah ukuran 28x10 cm memanjang)',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A5',
    custom_method: 'Sablon DTF',
    print_details: 'Depan saja (dada tengah ukuran A4)',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A6',
    custom_method: 'Sablon DTF',
    print_details: 'Depan saja (dada tengah ukuran A3)',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A7',
    custom_method: 'Sablon DTF',
    print_details: 'Depan (dada tengah) + Belakang (punggung) ukuran A4',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A8',
    custom_method: 'Sablon DTF',
    print_details: 'Depan (dada tengah ukuran A4) + Belakang (punggung) ukuran A3',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A9',
    custom_method: 'Sablon DTF',
    print_details: 'Depan (dada tengah ukuran A3) + Belakang (punggung) ukuran A3',
    is_custom_price: false,
    is_active: true,
  },
];

const TOTEBAG_PRINT_CONFIGS = [
  {
    code: '1S 10x10',
    custom_method: 'Sablon DTF',
    print_details: '1 Sisi 10x10, hanya di Tote Bag',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: '1S 25x20',
    custom_method: 'Sablon DTF',
    print_details: '1 Sisi 25x20, hanya di Tote Bag',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: '1S 25x35',
    custom_method: 'Sablon DTF',
    print_details: '1 Sisi 25x35, hanya di Tote Bag',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: '2S 10x10',
    custom_method: 'Sablon DTF',
    print_details: '2 Sisi 10x10, hanya di Tote Bag',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: '2S 25x20',
    custom_method: 'Sablon DTF',
    print_details: '2 Sisi 25x20, hanya di Tote Bag',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: '2S 25x35',
    custom_method: 'Sablon DTF',
    print_details: '2 Sisi 25x35, hanya di Tote Bag',
    is_custom_price: false,
    is_active: true,
  },
  {
    code: 'A.custom',
    custom_method: 'Sablon DTF',
    print_details: 'posisi kustom lainnya',
    is_custom_price: true,
    is_active: true,
  },
];

const PRINT_CONFIGS_BY_PRODUCT = {
  KAOS: [
    ...SHARED_SHIRT_SABLON_CONFIGS,
    {
      code: 'A.custom',
      custom_method: 'Sablon DTF',
      print_details: 'posisi kustom lainnya',
      is_custom_price: true,
      is_active: true,
    },
  ],
  POLO: [
    ...SHARED_SHIRT_SABLON_CONFIGS,
    {
      code: 'BORDIR_1T',
      custom_method: 'Bordir Komputer',
      print_details: 'Bordir 1 Titik (dada kiri/kanan)',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'BORDIR_2T',
      custom_method: 'Bordir Komputer',
      print_details: 'Bordir 2 Titik (depan + belakang/lengan)',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A.custom',
      custom_method: 'Bordir Komputer',
      print_details: 'posisi kustom lainnya',
      is_custom_price: true,
      is_active: true,
    },
  ],
  JERSEY: [
    {
      code: 'A.custom',
      custom_method: 'Sablon DTF',
      print_details: 'posisi kustom lainnya',
      is_custom_price: true,
      is_active: true,
    },
  ],
  TOPI: [
    {
      code: '1T',
      custom_method: 'Sablon DTF',
      print_details: '1 Titik, hanya di Topi',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '2T',
      custom_method: 'Sablon DTF',
      print_details: '2 Titik, hanya di Topi',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: '3T',
      custom_method: 'Sablon DTF',
      print_details: '3 Titik, hanya di Topi',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'BORDIR_1T',
      custom_method: 'Bordir Komputer',
      print_details: 'Bordir 1 Titik (Topi)',
      is_custom_price: false,
      is_active: true,
    },
    {
      code: 'A.custom',
      custom_method: 'Bordir Komputer',
      print_details: 'posisi kustom lainnya',
      is_custom_price: true,
      is_active: true,
    },
  ],
  TOTEBAG_VELCRO: TOTEBAG_PRINT_CONFIGS,
  TOTEBAG_ZIPPER: TOTEBAG_PRINT_CONFIGS,
};

// 36 warna resmi Master Data Katalog Produk OMS PT QA'OS + lainnya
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
  { catalog_number: null, name: 'lainnya', hex_code: null, is_active: true },
];

const KIDS_SIZES = Array.from({ length: 12 }, (_, idx) => ({
  size_code: String(idx + 2),
  sort_order: 15 + idx,
  surcharge: '0.00',
}));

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
  ...KIDS_SIZES,
];

function createEmptyState() {
  return {
    version: 1,
    seededAt: new Date().toISOString(),
    records: {
      users: [],
      products: [],
      product_print_configs: [],
      product_colors: [],
      product_allowed_colors: [],
      size_surcharges: [],
      product_price_rules: [],
      orders: [],
      order_items: [],
      payments: [],
      order_documents: [],
      order_status_logs: [],
    },
  };
}

function loadSeedState() {
  if (!fs.existsSync(SEED_STATE_PATH)) {
    return createEmptyState();
  }
  const parsed = JSON.parse(fs.readFileSync(SEED_STATE_PATH, 'utf8'));
  const base = createEmptyState();
  for (const key of Object.keys(base.records)) {
    if (Array.isArray(parsed?.records?.[key])) {
      base.records[key] = parsed.records[key];
    }
  }
  return base;
}

function saveSeedState(state) {
  state.seededAt = new Date().toISOString();
  fs.writeFileSync(SEED_STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
}

function addUniqueIds(list, items) {
  const set = new Set(list);
  for (const item of items) {
    set.add(item);
  }
  return Array.from(set);
}

function addUniqueColorPairs(list, pairs) {
  const seen = new Set(list.map((p) => `${p.product_id}:${p.color_id}`));
  const merged = [...list];
  for (const pair of pairs) {
    const k = `${pair.product_id}:${pair.color_id}`;
    if (!seen.has(k)) {
      seen.add(k);
      merged.push(pair);
    }
  }
  return merged;
}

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
  const totePrintCodes = ['1S 10x10', '1S 25x20', '1S 25x35', '2S 10x10', '2S 25x20', '2S 25x35'];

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

  // 1. KAOS — Cotton Combed 30s (Short Sleeve & Long Sleeve) & Cotton Combed 24s (Short Sleeve)
  for (const tier of tiers) {
    const tierOffset = tier === 'SATUAN' ? 14000 : 0;

    for (const sleeve of ['Short Sleeve', 'Long Sleeve']) {
      const sleeveAddon = sleeve === 'Long Sleeve' ? 9000 : 0;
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
        addRule('KAOS', pCode, 'Cotton Combed 24s', 'Short Sleeve', sz, tier, basePrice);
      }
    }
  }

  // 2. POLO — Lacoste Cotton Pique & Polyester (Short Sleeve & Long Sleeve, Sablon A1..A9 & Bordir 1T/2T)
  for (const tier of tiers) {
    const tierOffset = tier === 'SATUAN' ? 15000 : 0;

    for (const sleeve of ['Short Sleeve', 'Long Sleeve']) {
      const sleeveAddon = sleeve === 'Long Sleeve' ? 10000 : 0;

      for (const bCode of poloBordirCodes) {
        const bordirAddon = bCode === 'BORDIR_2T' ? 26000 : 0;
        const basePrice = 99000 + bordirAddon + sleeveAddon + tierOffset;
        for (const sz of poloSizes) {
          addRule('POLO', bCode, 'Lacoste Cotton Pique', sleeve, sz, tier, basePrice);
        }
      }

      for (const pCode of poloSablonCodes) {
        const basePrice = 89000 + printAddonByCode[pCode] + sleeveAddon + tierOffset;
        for (const sz of poloSizes) {
          addRule('POLO', pCode, 'Lacoste Cotton Pique', sleeve, sz, tier, basePrice);
        }
      }

      for (const bCode of poloBordirCodes) {
        const bordirAddon = bCode === 'BORDIR_2T' ? 22000 : 0;
        const basePrice = 64000 + bordirAddon + sleeveAddon + tierOffset;
        for (const sz of poloSizes) {
          addRule('POLO', bCode, 'Polyester', sleeve, sz, tier, basePrice);
        }
      }

      for (const pCode of poloSablonCodes) {
        const basePrice = 56000 + printAddonByCode[pCode] + sleeveAddon + tierOffset;
        for (const sz of poloSizes) {
          addRule('POLO', pCode, 'Polyester', sleeve, sz, tier, basePrice);
        }
      }
    }
  }

  // 3. TOPI — Baseball (None, All Size, Sablon 1T/2T/3T & Bordir 1T)
  const topiPrices = {
    '1T': 39000,
    '2T': 44000,
    '3T': 49000,
    BORDIR_1T: 54000,
  };
  for (const tier of tiers) {
    const tierOffset = tier === 'SATUAN' ? 10000 : 0;
    for (const [tCode, price] of Object.entries(topiPrices)) {
      addRule('TOPI', tCode, 'Baseball', 'None', 'All Size', tier, price + tierOffset);
    }
  }

  // 4. TOTEBAG_VELCRO & TOTEBAG_ZIPPER — Kanvas (None, all sizes & print configs)
  const toteSizeBase = {
    '25x35 cm': 22000,
    '30x35 cm': 23000,
    '30x40 cm': 24000,
    '35x40 cm': 26000,
  };
  const totePrintAddon = {
    '1S 10x10': 5000,
    '1S 25x20': 8000,
    '1S 25x35': 11000,
    '2S 10x10': 10000,
    '2S 25x20': 15000,
    '2S 25x35': 20000,
  };

  for (const prodCode of ['TOTEBAG_VELCRO', 'TOTEBAG_ZIPPER']) {
    const zipperOffset = prodCode === 'TOTEBAG_ZIPPER' ? 6000 : 0;
    for (const tier of tiers) {
      const tierOffset = tier === 'SATUAN' ? 7000 : 0;
      for (const sz of toteSizes) {
        for (const pCode of totePrintCodes) {
          const price = toteSizeBase[sz] + totePrintAddon[pCode] + zipperOffset + tierOffset;
          addRule(prodCode, pCode, 'Kanvas', 'None', sz, tier, price);
        }
      }
    }
  }

  return rules;
}

const PRICE_RULE_TEMPLATES = buildPriceRuleTemplates();

async function seedUsers(client, tracked) {
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
  const seedAccounts = [
    {
      email: process.env.SEED_ADMIN_EMAIL || 'admin@qaoskreasi.id',
      username: process.env.SEED_ADMIN_USERNAME || "Admin QA'OS",
      role: 'ADMIN',
      plainPassword: process.env.SEED_ADMIN_PASSWORD || 'QaosAdmin#2026',
      createdAt: '2026-11-01T09:00:00+07:00',
    },
    {
      email: process.env.SEED_OWNER_EMAIL || 'owner@qaoskreasi.id',
      username: process.env.SEED_OWNER_USERNAME || "Owner QA'OS",
      role: 'OWNER',
      plainPassword: process.env.SEED_OWNER_PASSWORD || 'QaosOwner#2026',
      createdAt: '2026-11-01T09:05:00+07:00',
    },
  ];

  let adminUserId = null;
  for (const account of seedAccounts) {
    const passwordHash = await bcrypt.hash(account.plainPassword, saltRounds);
    const res = await client.query(
      `
      INSERT INTO users (username, email, role, password_hash, is_active, created_at)
      VALUES ($1, $2, $3, $4, true, $5)
      ON CONFLICT (email) DO UPDATE
        SET username = EXCLUDED.username,
            role = EXCLUDED.role,
            password_hash = EXCLUDED.password_hash,
            is_active = EXCLUDED.is_active
      RETURNING id, (xmax = 0) AS inserted
      `,
      [account.username, account.email, account.role, passwordHash, account.createdAt]
    );

    const row = res.rows[0];
    if (row.inserted) tracked.users.push(row.id);
    if (account.role === 'ADMIN') adminUserId = row.id;
  }

  return adminUserId;
}

async function normalizeLegacyCatalogRows(client) {
  // Align legacy print config codes ('CUSTOM' -> 'A.custom', uppercase '1S 10X10' -> '1S 10x10')
  const codeRenames = [
    ['CUSTOM', 'A.custom'],
    ['1S 10X10', '1S 10x10'],
    ['1S 25X20', '1S 25x20'],
    ['1S 25X35', '1S 25x35'],
    ['2S 10X10', '2S 10x10'],
    ['2S 25X20', '2S 25x20'],
    ['2S 25X35', '2S 25x35'],
  ];

  for (const [legacyCode, nextCode] of codeRenames) {
    await client.query(
      `
      UPDATE product_print_configs ppc
      SET code = $2
      WHERE ppc.code = $1
        AND NOT EXISTS (
          SELECT 1 FROM product_print_configs existing
          WHERE existing.product_id = ppc.product_id AND existing.code = $2
        )
      `,
      [legacyCode, nextCode]
    );
  }

  // Align legacy Topi material_code ('Bahan Topi Baseball' -> 'Baseball')
  await client.query(
    `
    UPDATE product_price_rules ppr
    SET material_code = 'Baseball'
    WHERE ppr.material_code = 'Bahan Topi Baseball'
      AND NOT EXISTS (
        SELECT 1 FROM product_price_rules existing
        WHERE existing.product_id = ppr.product_id
          AND COALESCE(existing.print_config_id, 0) = COALESCE(ppr.print_config_id, 0)
          AND existing.material_code = 'Baseball'
          AND existing.sleeve_type = ppr.sleeve_type
          AND existing.size_code = ppr.size_code
          AND existing.price_tier = ppr.price_tier
      )
    `
  );
}

async function seedProductsAndConfigs(client, tracked) {
  const productIdByCode = new Map();
  const printConfigIdByKey = new Map();

  for (const prod of PRODUCTS) {
    const res = await client.query(
      `
      INSERT INTO products (
        code, name, description, starting_price, estimated_lead_days, grosir_min_qty, is_active, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, now())
      ON CONFLICT (code) DO UPDATE
        SET name = EXCLUDED.name,
            description = EXCLUDED.description,
            starting_price = EXCLUDED.starting_price,
            estimated_lead_days = EXCLUDED.estimated_lead_days,
            grosir_min_qty = EXCLUDED.grosir_min_qty,
            is_active = EXCLUDED.is_active,
            updated_at = now()
      RETURNING id, (xmax = 0) AS inserted
      `,
      [
        prod.code,
        prod.name,
        prod.description,
        prod.starting_price,
        prod.estimated_lead_days,
        prod.grosir_min_qty,
        prod.is_active,
      ]
    );

    const productId = res.rows[0].id;
    if (res.rows[0].inserted) tracked.products.push(productId);
    productIdByCode.set(prod.code, productId);

    const configs = PRINT_CONFIGS_BY_PRODUCT[prod.code] || [];
    for (const cfg of configs) {
      const displayName = `${cfg.code} — ${cfg.print_details}`;
      const cfgRes = await client.query(
        `
        INSERT INTO product_print_configs (
          product_id, code, custom_method, name, print_details, is_custom_price, is_active, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, now())
        ON CONFLICT (product_id, code) DO UPDATE
          SET custom_method = EXCLUDED.custom_method,
              name = EXCLUDED.name,
              print_details = EXCLUDED.print_details,
              is_custom_price = EXCLUDED.is_custom_price,
              is_active = EXCLUDED.is_active,
              updated_at = now()
        RETURNING id, (xmax = 0) AS inserted
        `,
        [
          productId,
          cfg.code,
          cfg.custom_method,
          displayName,
          cfg.print_details,
          cfg.is_custom_price,
          cfg.is_active,
        ]
      );

      const configId = cfgRes.rows[0].id;
      if (cfgRes.rows[0].inserted) tracked.product_print_configs.push(configId);
      printConfigIdByKey.set(`${prod.code}:${cfg.code}`, configId);
    }
  }

  return { productIdByCode, printConfigIdByKey };
}

async function seedColorsSizesAndAllowedColors(client, productIdByCode, tracked) {
  const colorIdByCatalogNumber = new Map();
  const allColorIds = [];

  for (const color of PRODUCT_COLORS) {
    const res = await client.query(
      `
      INSERT INTO product_colors (catalog_number, name, hex_code, is_active, updated_at)
      VALUES ($1, $2, $3, $4, now())
      ON CONFLICT (name) DO UPDATE
        SET catalog_number = EXCLUDED.catalog_number,
            hex_code = EXCLUDED.hex_code,
            is_active = EXCLUDED.is_active,
            updated_at = now()
      RETURNING id, (xmax = 0) AS inserted
      `,
      [color.catalog_number, color.name, color.hex_code, color.is_active]
    );

    const colorId = res.rows[0].id;
    if (res.rows[0].inserted) tracked.product_colors.push(colorId);
    allColorIds.push(colorId);
    if (color.catalog_number !== null) {
      colorIdByCatalogNumber.set(color.catalog_number, colorId);
    }
  }

  for (const productId of productIdByCode.values()) {
    for (const colorId of allColorIds) {
      const pacRes = await client.query(
        `
        INSERT INTO product_allowed_colors (product_id, color_id)
        VALUES ($1, $2)
        ON CONFLICT (product_id, color_id) DO NOTHING
        RETURNING product_id, color_id
        `,
        [productId, colorId]
      );
      if (pacRes.rows.length > 0) {
        tracked.product_allowed_colors.push({
          product_id: pacRes.rows[0].product_id,
          color_id: pacRes.rows[0].color_id,
        });
      }
    }
  }

  for (const sz of SIZE_SURCHARGES) {
    const szRes = await client.query(
      `
      INSERT INTO size_surcharges (size_code, sort_order, surcharge)
      VALUES ($1, $2, $3)
      ON CONFLICT (size_code) DO UPDATE
        SET sort_order = EXCLUDED.sort_order,
            surcharge = EXCLUDED.surcharge
      RETURNING size_code, (xmax = 0) AS inserted
      `,
      [sz.size_code, sz.sort_order, sz.surcharge]
    );
    if (szRes.rows[0].inserted) tracked.size_surcharges.push(szRes.rows[0].size_code);
  }

  return colorIdByCatalogNumber;
}

async function seedPriceRules(client, productIdByCode, printConfigIdByKey, tracked) {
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
        `UPDATE product_price_rules SET unit_price = $1, updated_at = now() WHERE id = $2`,
        [rule.unit_price, existing.rows[0].id]
      );
    } else {
      const ins = await client.query(
        `
        INSERT INTO product_price_rules (
          product_id, print_config_id, material_code, sleeve_type, size_code, price_tier, unit_price, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, now())
        RETURNING id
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
      tracked.product_price_rules.push(ins.rows[0].id);
    }
  }
}

async function seedSampleOrders(
  client,
  adminUserId,
  productIdByCode,
  printConfigIdByKey,
  colorIdByCatalogNumber,
  tracked
) {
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
            product_type: 'Kaos',
            customization_notes: 'A2',
            customization_type: 'Sablon DTF',
            color: 'Navy Tua',
            material: 'Cotton Combed 30s',
            sleeve_type: 'Short Sleeve',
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
          sleeve_type: 'Short Sleeve',
          is_grosir_applied: true,
          is_custom_price: false,
          custom_price_reason: null,
          base_unit_price: '56000.00',
          size_breakdown: {
            M: { qty: 30, surcharge: 0 },
          },
          total_qty: 30,
          line_total: '1680000.00',
          custom_print_notes: null,
          design_mockup_url: 'https://storage.qaos.id/mockups/qaos-202611-001-kaos.png',
          production_notes: 'Sablon DTF A2 sesuai katalog',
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
          status: 'ISSUED',
          issued_date: '2026-11-20',
          due_date: '2026-11-27',
          notes: 'Penawaran resmi pesanan Kaos Cotton Combed 30s (DP 50%)',
          pdf_url: 'https://storage.qaos.id/docs/QUO-QAOS-202611-001.pdf',
          generated_at: '2026-11-20T11:00:00+07:00',
        },
        {
          doc_type: 'INVOICE_DP',
          doc_number: 'INV-DP/QAOS/202611/001',
          status: 'ISSUED',
          issued_date: '2026-11-20',
          due_date: '2026-11-20',
          notes: 'Invoice pembayaran DP 50% terverifikasi',
          pdf_url: 'https://storage.qaos.id/docs/INV-DP-QAOS-202611-001.pdf',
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
    let isNewOrder = false;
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
            created_by = COALESCE(created_by, $18),
            updated_at = $19
        WHERE id = $20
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
          adminUserId,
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
          created_by, created_at, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8::jsonb, $9,
          $10, $11, $12, $13,
          $14, $15, $16, $17, $18,
          $19, $20, $21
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
          adminUserId,
          ord.created_at,
          ord.updated_at,
        ]
      );
      orderId = insRes.rows[0].id;
      isNewOrder = true;
      tracked.orders.push(orderId);
    }

    for (const item of ord.items) {
      const productId = productIdByCode.get(item.productCode);
      const printConfigId = printConfigIdByKey.get(`${item.productCode}:${item.printCode}`);
      const colorId = colorIdByCatalogNumber.get(item.colorCatalogNumber);
      const sleeveType = normalizeSleeve(item.sleeve_type);

      const itemRes = await client.query(
        `
        INSERT INTO order_items (
          order_id, product_id, print_config_id, color_id, material, sleeve_type,
          is_grosir_applied, is_custom_price, custom_price_reason,
          base_unit_price, size_breakdown, total_qty, line_total,
          custom_print_notes, design_mockup_url, production_notes
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9,
          $10, $11::jsonb, $12, $13,
          $14, $15, $16
        )
        RETURNING id
        `,
        [
          orderId,
          productId,
          printConfigId,
          colorId,
          item.material,
          sleeveType,
          item.is_grosir_applied,
          item.is_custom_price,
          item.custom_price_reason,
          item.base_unit_price,
          JSON.stringify(item.size_breakdown),
          item.total_qty,
          item.line_total,
          item.custom_print_notes,
          item.design_mockup_url,
          item.production_notes,
        ]
      );
      if (isNewOrder) tracked.order_items.push(itemRes.rows[0].id);
    }

    for (const pay of ord.payments) {
      const payRes = await client.query(
        `
        INSERT INTO payments (
          order_id, payment_stage, amount, payment_method,
          proof_image_url, status, rejection_reason, paid_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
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
      if (isNewOrder) tracked.payments.push(payRes.rows[0].id);
    }

    for (const doc of ord.documents) {
      const docRes = await client.query(
        `
        INSERT INTO order_documents (
          order_id, doc_type, doc_number, status, issued_date, due_date, notes, pdf_url, created_by, generated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (doc_number) DO UPDATE
          SET order_id = EXCLUDED.order_id,
              doc_type = EXCLUDED.doc_type,
              status = EXCLUDED.status,
              issued_date = EXCLUDED.issued_date,
              due_date = EXCLUDED.due_date,
              notes = EXCLUDED.notes,
              pdf_url = EXCLUDED.pdf_url,
              created_by = EXCLUDED.created_by,
              generated_at = EXCLUDED.generated_at
        RETURNING id, (xmax = 0) AS inserted
        `,
        [
          orderId,
          doc.doc_type,
          doc.doc_number,
          doc.status,
          doc.issued_date,
          doc.due_date,
          doc.notes,
          doc.pdf_url,
          adminUserId,
          doc.generated_at,
        ]
      );
      if (isNewOrder && docRes.rows[0].inserted) tracked.order_documents.push(docRes.rows[0].id);
    }

    for (const log of ord.statusLogs) {
      const logRes = await client.query(
        `
        INSERT INTO order_status_logs (order_id, from_status, to_status, notes, changed_by, created_at)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id
        `,
        [orderId, log.from_status, log.to_status, log.notes, adminUserId, log.created_at]
      );
      if (isNewOrder) tracked.order_status_logs.push(logRes.rows[0].id);
    }
  }
}

async function seedUp() {
  const state = loadSeedState();
  const tracked = createEmptyState().records;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await normalizeLegacyCatalogRows(client);
    const adminUserId = await seedUsers(client, tracked);
    const { productIdByCode, printConfigIdByKey } = await seedProductsAndConfigs(client, tracked);
    const colorIdByCatalogNumber = await seedColorsSizesAndAllowedColors(
      client,
      productIdByCode,
      tracked
    );
    await seedPriceRules(client, productIdByCode, printConfigIdByKey, tracked);

    if (process.env.SEED_SAMPLE_ORDERS !== 'false') {
      await seedSampleOrders(
        client,
        adminUserId,
        productIdByCode,
        printConfigIdByKey,
        colorIdByCatalogNumber,
        tracked
      );
    }

    await client.query('COMMIT');

    for (const key of Object.keys(tracked)) {
      if (key === 'product_allowed_colors') {
        state.records[key] = addUniqueColorPairs(state.records[key], tracked[key]);
      } else {
        state.records[key] = addUniqueIds(state.records[key], tracked[key]);
      }
    }
    saveSeedState(state);

    const newlyCreatedCount = Object.values(tracked).reduce((acc, arr) => acc + arr.length, 0);
    console.log(
      `Seed up completed successfully. Newly created records tracked: ${newlyCreatedCount} (state saved to ${path.basename(SEED_STATE_PATH)}).`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed up failed, transaction rolled back:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

async function deleteByIds(client, table, idColumn, ids) {
  if (!ids || ids.length === 0) return 0;
  const res = await client.query(`DELETE FROM ${table} WHERE ${idColumn} = ANY($1)`, [ids]);
  return res.rowCount;
}

async function seedDown() {
  if (!fs.existsSync(SEED_STATE_PATH)) {
    console.log('No .seed-state.json found. Nothing to roll back.');
    await pool.end();
    return;
  }

  const state = loadSeedState();
  const r = state.records;
  const totalTracked = Object.values(r).reduce((acc, arr) => acc + arr.length, 0);
  if (totalTracked === 0) {
    fs.unlinkSync(SEED_STATE_PATH);
    console.log('Seed state is empty. Removed .seed-state.json.');
    await pool.end();
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Delete in reverse foreign-key order, preserving manually created records
    const deletedLogs = await deleteByIds(client, 'order_status_logs', 'id', r.order_status_logs);
    const deletedDocs = await deleteByIds(client, 'order_documents', 'id', r.order_documents);
    const deletedPays = await deleteByIds(client, 'payments', 'id', r.payments);
    const deletedItems = await deleteByIds(client, 'order_items', 'id', r.order_items);
    const deletedOrders = await deleteByIds(client, 'orders', 'id', r.orders);
    const deletedRules = await deleteByIds(
      client,
      'product_price_rules',
      'id',
      r.product_price_rules
    );

    let deletedAllowedColors = 0;
    for (const pair of r.product_allowed_colors) {
      const res = await client.query(
        `DELETE FROM product_allowed_colors WHERE product_id = $1 AND color_id = $2`,
        [pair.product_id, pair.color_id]
      );
      deletedAllowedColors += res.rowCount;
    }

    // Only delete catalog rows if not referenced by manually created order_items
    let deletedPrintConfigs = 0;
    if (r.product_print_configs.length > 0) {
      const res = await client.query(
        `
        DELETE FROM product_print_configs ppc
        WHERE ppc.id = ANY($1)
          AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.print_config_id = ppc.id)
          AND NOT EXISTS (SELECT 1 FROM product_price_rules ppr WHERE ppr.print_config_id = ppc.id)
        `,
        [r.product_print_configs]
      );
      deletedPrintConfigs = res.rowCount;
    }

    const deletedSizes = await deleteByIds(
      client,
      'size_surcharges',
      'size_code',
      r.size_surcharges
    );

    let deletedColors = 0;
    if (r.product_colors.length > 0) {
      const res = await client.query(
        `
        DELETE FROM product_colors pc
        WHERE pc.id = ANY($1)
          AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.color_id = pc.id)
          AND NOT EXISTS (SELECT 1 FROM product_allowed_colors pac WHERE pac.color_id = pc.id)
        `,
        [r.product_colors]
      );
      deletedColors = res.rowCount;
    }

    let deletedProducts = 0;
    if (r.products.length > 0) {
      const res = await client.query(
        `
        DELETE FROM products p
        WHERE p.id = ANY($1)
          AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = p.id)
          AND NOT EXISTS (SELECT 1 FROM product_print_configs ppc WHERE ppc.product_id = p.id)
          AND NOT EXISTS (SELECT 1 FROM product_price_rules ppr WHERE ppr.product_id = p.id)
          AND NOT EXISTS (SELECT 1 FROM product_allowed_colors pac WHERE pac.product_id = p.id)
        `,
        [r.products]
      );
      deletedProducts = res.rowCount;
    }

    let deletedUsers = 0;
    if (r.users.length > 0) {
      const res = await client.query(
        `
        DELETE FROM users u
        WHERE u.id = ANY($1)
          AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.created_by = u.id)
          AND NOT EXISTS (SELECT 1 FROM order_documents od WHERE od.created_by = u.id)
          AND NOT EXISTS (SELECT 1 FROM order_status_logs osl WHERE osl.changed_by = u.id)
        `,
        [r.users]
      );
      deletedUsers = res.rowCount;
    }

    await client.query('COMMIT');
    fs.unlinkSync(SEED_STATE_PATH);

    console.log('Seed down completed successfully:', {
      order_status_logs: deletedLogs,
      order_documents: deletedDocs,
      payments: deletedPays,
      order_items: deletedItems,
      orders: deletedOrders,
      product_price_rules: deletedRules,
      product_allowed_colors: deletedAllowedColors,
      product_print_configs: deletedPrintConfigs,
      size_surcharges: deletedSizes,
      product_colors: deletedColors,
      products: deletedProducts,
      users: deletedUsers,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed down failed, transaction rolled back:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

const command = (process.argv[2] || 'up').toLowerCase();
if (command === 'down') {
  seedDown();
} else if (command === 'up') {
  seedUp();
} else {
  console.error(`Unknown seed command "${command}". Use "up" or "down".`);
  process.exit(1);
}
