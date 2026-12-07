import { useState, useMemo, useEffect } from "react";
import {
  X,
  Pencil,
  Package,
  HelpCircle,
  Check,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { orderApi } from "../../../services/orderService";
import "../../../styles/css/edit-order-modal.css";

const FALLBACK_SLEEVE_TYPES = [
  "Short Sleeve",
  "Short Sleeve Anak",
  "Short Sleeve Oversize",
  "Short Sleeve Slimfit",
  "Long Sleeve",
  "Long Sleeve Anak",
  "Rib Long Sleeve",
  "Raglan",
  "None",
  "lainnya",
];

const FALLBACK_COLORS = [
  "Abu Tua",
  "Merah Maron",
  "Putih Bersih",
  "Hitam Solid",
  "Mustard",
  "Navy Tua",
  "Hijau Army",
  "Merah Solid",
  "Abu Misty M71",
  "Biru Turkish",
  "Biru Benhur",
  "Hijau Botol",
  "Orange",
  "Pink Baby",
  "Kuning Kenari",
  "Coklat Tua",
  "Biru Baby",
  "Hijau Tosca",
  "Cream",
  "Pink Fanta",
  "Ungu Lilac",
  "Teracota",
  "Dusty Pink",
  "Hijau Neon",
  "Ungu Violet",
  "Khaki",
  "Sage Green",
  "Steel Blue",
  "Salem",
  "Classic Blue",
  "Mint",
  "Caramel",
  "Pale Yellow",
  "Forest Green",
  "Light Gray",
  "Hijau Fuji",
  "lainnya",
];

const FALLBACK_METHODS = [
  "Sablon DTF",
  "Sablon UV",
  "Sablon Polyflex Glow in The Dark",
  "Sablon Polyflex Bludru",
  "Sablon Polyflex Metallic",
  "Bordir Komputer",
  "lainnya",
];

const FALLBACK_PRINT_CONFIGS = [
  { code: "A1", label: "A1 — Depan saja (spesifik dada kiri/kanan)" },
  {
    code: "A2",
    label: "A2 — Depan (dada kiri/kanan) + Belakang (punggung) ukuran A4",
  },
  {
    code: "A3",
    label: "A3 — Depan (dada kiri/kanan) + Belakang (punggung) ukuran A3",
  },
  {
    code: "A4",
    label: "A4 — Depan saja (dada tengah ukuran 28x10 cm memanjang)",
  },
  { code: "A5", label: "A5 — Depan saja (dada tengah ukuran A4)" },
  { code: "A6", label: "A6 — Depan saja (dada tengah ukuran A3)" },
  {
    code: "A7",
    label: "A7 — Depan (dada tengah) + Belakang (punggung) ukuran A4",
  },
  {
    code: "A8",
    label: "A8 — Depan (dada tengah ukuran A4) + Belakang (punggung) ukuran A3",
  },
  {
    code: "A9",
    label: "A9 — Depan (dada tengah ukuran A3) + Belakang (punggung) ukuran A3",
  },
  { code: "1T", label: "1T — 1 Titik, hanya di Topi" },
  { code: "2T", label: "2T — 2 Titik, hanya di Topi" },
  { code: "3T", label: "3T — 3 Titik, hanya di Topi" },
  { code: "1S 10x10", label: "1S 10x10 — 1 Sisi 10x10, hanya di Tote Bag" },
  { code: "1S 25x20", label: "1S 25x20 — 1 Sisi 25x20, hanya di Tote Bag" },
  { code: "1S 25x35", label: "1S 25x35 — 1 Sisi 25x35, hanya di Tote Bag" },
  { code: "2S 10x10", label: "2S 10x10 — 2 Sisi 10x10, hanya di Tote Bag" },
  { code: "2S 25x20", label: "2S 25x20 — 2 Sisi 25x20, hanya di Tote Bag" },
  { code: "2S 25x35", label: "2S 25x35 — 2 Sisi 25x35, hanya di Tote Bag" },
  { code: "A.custom", label: "A.custom — posisi kustom lainnya" },
];

const formatCurrency = (val) =>
  new Intl.NumberFormat("id-ID").format(Math.max(0, Math.round(val || 0)));

export default function EditOrderModal(props) {
  const { isOpen, order } = props;

  return (
    <EditOrderModalForm
      key={`${isOpen}:${JSON.stringify(order)}`}
      {...props}
    />
  );
}

function EditOrderModalForm({
  isOpen,
  onClose,
  order,
  onSaveOrder,
}) {
  const [customer, setCustomer] = useState(order?.customer || "");
  const [contact, setContact] = useState(order?.contact || "");
  const [phone, setPhone] = useState(order?.phone || "");
  const [address, setAddress] = useState(order?.address || "");

  const [color, setColor] = useState(order?.color || "Navy Tua");
  const [sleeve, setSleeve] = useState(
    order?.sleeve || order?.sleeveType || "Short Sleeve"
  );
  const [method, setMethod] = useState(order?.method || "Sablon DTF");
  const [sizes, setSizes] = useState(order?.sizes || "");
  const [printPosition, setPrintPosition] = useState(
    order?.printPosition || "A1"
  );
  const [customPositionDetail, setCustomPositionDetail] = useState(
    order?.printPosition === "A.custom" &&
      order?.customPosition &&
      order?.customPosition !== "posisi kustom lainnya"
      ? order.customPosition
      : ""
  );
  const [deadline, setDeadline] = useState(order?.deadline || "");
  const [notes, setNotes] = useState(order?.notes || "");

  const [discountInput, setDiscountInput] = useState(() => {
    const initial = Number(order?.discount) || 0;
    return initial > 0 ? String(initial) : "";
  });
  const [discountNote, setDiscountNote] = useState(order?.discountNote || "");
  const [showPositionGuide, setShowPositionGuide] = useState(false);

  const [catalogData, setCatalogData] = useState({
    colors: FALLBACK_COLORS,
    sleeveTypes: FALLBACK_SLEEVE_TYPES,
    customizationTypes: FALLBACK_METHODS,
    printConfigs: [],
  });

  // Ambil Master Data Katalog langsung dari database PostgreSQL
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;

    orderApi
      .getCatalog()
      .then((data) => {
        if (!isMounted) return;
        const dbColorNames = Array.isArray(data.colors)
          ? data.colors.map((c) => c.name).filter(Boolean)
          : [];

        setCatalogData({
          colors: dbColorNames.length ? dbColorNames : FALLBACK_COLORS,
          sleeveTypes: data.sleeveTypes?.length
            ? data.sleeveTypes
            : FALLBACK_SLEEVE_TYPES,
          customizationTypes: data.customizationTypes?.length
            ? data.customizationTypes
            : FALLBACK_METHODS,
          printConfigs: Array.isArray(data.printConfigs) ? data.printConfigs : [],
        });
      })
      .catch(() => {
        // Gunakan fallback jika gagal memuat katalog
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Filter kode posisi sablon sesuai kategori produk (Kaos, Polo, Jersey, Topi, Tote Bag)
  const availablePrintConfigs = useMemo(() => {
    if (!catalogData.printConfigs.length) return FALLBACK_PRINT_CONFIGS;

    const prodName = (order?.productName || "").toLowerCase();
    const matched = catalogData.printConfigs.filter((cfg) => {
      const pName = (cfg.product_name || "").toLowerCase();
      if (prodName.includes("polo")) return pName === "kaos polo";
      if (prodName.includes("jersey")) return pName === "jersey";
      if (prodName.includes("topi")) return pName === "topi";
      if (prodName.includes("zipper")) return pName === "tote bag zipper";
      if (prodName.includes("velcro") || prodName.includes("tote"))
        return pName.includes("tote bag");
      return pName === "kaos";
    });

    const sourceList = matched.length ? matched : catalogData.printConfigs;
    const uniqueMap = new Map();

    for (const cfg of sourceList) {
      if (!uniqueMap.has(cfg.code)) {
        uniqueMap.set(cfg.code, {
          code: cfg.code,
          label: cfg.name || `${cfg.code} — ${cfg.print_details}`,
          details: cfg.print_details,
        });
      }
    }

    return Array.from(uniqueMap.values());
  }, [catalogData.printConfigs, order?.productName]);

  const pricing = useMemo(() => {
    const qty = Number(order?.quantity) || 1;
    const baseSubtotal =
      Number(order?.subtotal) ||
      (Number(order?.total) || 0) + (Number(order?.discount) || 0);
    const numericDiscount = Number(discountInput) || 0;
    const validDiscount = Math.min(Math.max(0, numericDiscount), baseSubtotal);
    const newTotal = Math.max(0, baseSubtotal - validDiscount);
    const dpPaid =
      order?.dpPaid != null
        ? Number(order.dpPaid)
        : Math.round((Number(order?.total) || newTotal) * 0.5);
    const remaining = Math.max(0, newTotal - dpPaid);

    return {
      qty,
      subtotal: baseSubtotal,
      discount: validDiscount,
      newTotal,
      dpPaid,
      remaining,
    };
  }, [order, discountInput]);

  const handleDiscountChange = (e) => {
    const rawDigits = e.target.value.replace(/\D/g, "");
    const cleaned = rawDigits.replace(/^0+(?=\d)/, "");
    setDiscountInput(cleaned);
  };

  const applyQuickDiscount = (type, value) => {
    if (type === "nominal") {
      setDiscountInput(String(value));
    } else if (type === "percent") {
      setDiscountInput(String(Math.round((pricing.subtotal * value) / 100)));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const selectedConfig = availablePrintConfigs.find(
      (cfg) => cfg.code === printPosition
    );
    const isCustomPos = printPosition === "A.custom";

    const updatedOrder = {
      ...order,
      customer: customer.trim(),
      contact: contact.trim(),
      phone: phone.trim(),
      address: address.trim(),
      color: color.trim(),
      sleeve: sleeve.trim(),
      sleeveType: sleeve.trim(),
      method: method.trim(),
      sizes: sizes.trim(),
      printPosition,
      customPosition: isCustomPos
        ? customPositionDetail.trim() || "posisi kustom lainnya"
        : selectedConfig?.details || selectedConfig?.label || printPosition,
      deadline: deadline.trim(),
      notes: notes.trim(),
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      discountNote: discountNote.trim(),
      total: pricing.newTotal,
      dpPaid: pricing.dpPaid,
    };

    onSaveOrder?.(updatedOrder);
  };

  return (
    <AnimatePresence>
      {isOpen && order && (
        <motion.div
          className="edit-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="edit-modal-container"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER */}
            <div className="edit-modal-header">
              <div className="edit-modal-title-group">
                <div className="edit-modal-icon">
                  <Pencil size={16} />
                </div>
                <div>
                  <h2>Edit Detail Pesanan</h2>
                  <p>
                    Perbarui informasi pelanggan, rincian item, dan penyesuaian
                    diskon pesanan <span>{order.id}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="edit-modal-close"
                onClick={onClose}
                aria-label="Tutup modal"
              >
                <X size={16} />
              </button>
            </div>

            {/* BODY FORM */}
            <form onSubmit={handleSubmit} className="edit-modal-body">
              {/* 1. INFORMASI PELANGGAN */}
              <div className="edit-section">
                <div className="edit-section-title">
                  <span className="edit-step-badge">1</span>
                  <span>INFORMASI PELANGGAN</span>
                </div>

                <div className="edit-grid-2">
                  <div className="edit-field">
                    <label>Perusahaan / Instansi</label>
                    <input
                      type="text"
                      value={customer}
                      onChange={(e) => setCustomer(e.target.value)}
                      required
                    />
                  </div>

                  <div className="edit-field">
                    <label>Nama Kontak Pemesan</label>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <label>Nomor WhatsApp</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <label>Alamat Pengiriman</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* 2. RINCIAN ITEM & SPESIFIKASI PESANAN */}
              <div className="edit-section">
                <div className="edit-section-title">
                  <span className="edit-step-badge">2</span>
                  <span>RINCIAN ITEM &amp; SPESIFIKASI PESANAN</span>
                </div>

                {/* KARTU RINGKASAN PRODUK */}
                <div className="edit-product-banner">
                  <div className="edit-product-left">
                    <div className="edit-product-icon">
                      <Package size={18} />
                    </div>
                    <div>
                      <strong>{order.productName || "Kaos Cotton Combed 30s"}</strong>
                      <p>
                        {method || "Sablon DTF"} • {color || "Navy Tua"} •{" "}
                        {sleeve || "Short Sleeve"}
                      </p>
                      <span>
                        {order.productName || "Produk"} • {color || "-"} •{" "}
                        {pricing.qty} pcs
                      </span>
                    </div>
                  </div>
                  <span className="edit-qty-pill">{pricing.qty} pcs</span>
                </div>

                {/* BARIS 1: Warna | Tipe Sleeve | Metode */}
                <div className="edit-grid-3" style={{ marginTop: "14px" }}>
                  <div className="edit-field">
                    <label>Warna (Master Color)</label>
                    <input
                      type="text"
                      list="qaos-master-colors"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      placeholder="Pilih / ketik warna..."
                    />
                    <datalist id="qaos-master-colors">
                      {catalogData.colors.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>

                  <div className="edit-field">
                    <label>Tipe Sleeve (sleeve_type)</label>
                    <select
                      value={sleeve}
                      onChange={(e) => setSleeve(e.target.value)}
                    >
                      {!catalogData.sleeveTypes.includes(sleeve) && sleeve && (
                        <option value={sleeve}>{sleeve}</option>
                      )}
                      {catalogData.sleeveTypes.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="edit-field">
                    <label>Metode (customization_type)</label>
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                    >
                      {!catalogData.customizationTypes.includes(method) &&
                        method && <option value={method}>{method}</option>}
                      {catalogData.customizationTypes.map((ct) => (
                        <option key={ct} value={ct}>
                          {ct}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* BARIS 2: Ukuran | Posisi Sablon / Custom */}
                <div className="edit-grid-sablon" style={{ marginTop: "12px" }}>
                  <div className="edit-field">
                    <label>Ukuran</label>
                    <input
                      type="text"
                      value={sizes}
                      onChange={(e) => setSizes(e.target.value)}
                      placeholder="M (10), L (15), XL (5)"
                    />
                  </div>

                  <div className="edit-field">
                    <div className="edit-label-row">
                      <label>Posisi Sablon / Print Config (Katalog QA&apos;OS)</label>
                      <button
                        type="button"
                        className="edit-guide-btn"
                        onClick={() => setShowPositionGuide((prev) => !prev)}
                      >
                        <HelpCircle size={12} />
                        <span>Panduan Kode Posisi</span>
                      </button>
                    </div>

                    <div className="edit-sablon-select-box">
                      <span className="edit-sablon-code">{printPosition}</span>
                      <select
                        value={printPosition}
                        onChange={(e) => setPrintPosition(e.target.value)}
                      >
                        {!availablePrintConfigs.some(
                          (item) => item.code === printPosition
                        ) &&
                          printPosition && (
                            <option value={printPosition}>
                              {printPosition}
                            </option>
                          )}
                        {availablePrintConfigs.map((item) => (
                          <option key={item.code} value={item.code}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {printPosition === "A.custom" && (
                      <div style={{ marginTop: "8px" }}>
                        <input
                          type="text"
                          value={customPositionDetail}
                          onChange={(e) =>
                            setCustomPositionDetail(e.target.value)
                          }
                          placeholder="Tulis detail titik cetak kustom (misal: Lengan kiri 8x8 cm + Tengkuk)"
                          required
                        />
                      </div>
                    )}

                    <div className="edit-sablon-helper">
                      <span>
                        Master Data Katalog PT QA&apos;OS Kreasi Indonesia
                      </span>
                      <strong>Standar Presisi QA&apos;OS</strong>
                    </div>

                    {showPositionGuide && (
                      <div className="edit-guide-popover">
                        <strong>Panduan Master Print Config QA&apos;OS:</strong>
                        <p>
                          A1–A3: Dada Kiri/Kanan (+ Punggung A4/A3) • A4–A6:
                          Dada Tengah (28x10, A4, A3) • A7–A9: Dada Tengah +
                          Punggung (A4/A3) • 1T–3T: Khusus Topi • 1S–2S: Khusus
                          Tote Bag • A.custom: Posisi kustom lainnya.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* DEADLINE */}
                <div
                  className="edit-field"
                  style={{ marginTop: "12px", maxWidth: "240px" }}
                >
                  <label>Deadline</label>
                  <input
                    type="text"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    placeholder="27 Nov 2026"
                  />
                </div>

                {/* CATATAN PESANAN */}
                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <label>Catatan pesanan</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Catatan produksi / sablon..."
                  />
                </div>
              </div>

              {/* 3. PENYESUAIAN DISKON & TAGIHAN */}
              <div className="edit-section">
                <div className="edit-section-title">
                  <span className="edit-step-badge">3</span>
                  <span>PENYESUAIAN DISKON &amp; TAGIHAN</span>
                </div>

                <div className="edit-subtotal-bar">
                  <span>Subtotal Produk ({pricing.qty} pcs)</span>
                  <strong>Rp {formatCurrency(pricing.subtotal)}</strong>
                </div>

                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <div className="edit-label-row">
                    <label>Nominal Diskon (Rp)</label>
                    <div className="edit-quick-discounts">
                      <span>Opsi Cepat:</span>
                      <button
                        type="button"
                        onClick={() => applyQuickDiscount("nominal", 50000)}
                      >
                        50rb
                      </button>
                      <button
                        type="button"
                        onClick={() => applyQuickDiscount("nominal", 100000)}
                      >
                        100rb
                      </button>
                      <button
                        type="button"
                        onClick={() => applyQuickDiscount("percent", 5)}
                      >
                        5%
                      </button>
                      <button
                        type="button"
                        onClick={() => applyQuickDiscount("percent", 10)}
                      >
                        10%
                      </button>
                    </div>
                  </div>

                  <div className="edit-currency-input">
                    <span>Rp</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={discountInput}
                      onChange={handleDiscountChange}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <label>Catatan / Alasan Diskon (Opsional)</label>
                  <input
                    type="text"
                    value={discountNote}
                    onChange={(e) => setDiscountNote(e.target.value)}
                    placeholder="Diskon negosiasi quotation / repeat order"
                  />
                </div>

                {/* BOX KALKULASI DINAMIS TAGIHAN */}
                <div className="edit-calc-box">
                  <span className="edit-calc-header">KALKULASI DINAMIS TAGIHAN</span>

                  <div className="edit-calc-row main">
                    <span>Total Tagihan Baru</span>
                    <strong>Rp {formatCurrency(pricing.newTotal)}</strong>
                  </div>

                  <div className="edit-calc-row sub">
                    <span>DP Diterima (Tetap)</span>
                    <span className="dp-green">
                      Rp {formatCurrency(pricing.dpPaid)}
                    </span>
                  </div>

                  <div className="edit-calc-divider" />

                  <div className="edit-calc-row balance">
                    <span>Sisa Pembayaran Pelunasan</span>
                    <strong>Rp {formatCurrency(pricing.remaining)}</strong>
                  </div>
                </div>
              </div>

              {/* FOOTER BUTTONS */}
              <div className="edit-modal-footer">
                <button
                  type="button"
                  className="btn-edit-cancel"
                  onClick={onClose}
                >
                  Batal
                </button>
                <button type="submit" className="btn-edit-save">
                  <Check size={15} />
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}