import { useState, useMemo } from "react";
import {
  X,
  Pencil,
  Package,
  HelpCircle,
  Check,
} from "lucide-react";
import "../../../styles/css/edit-order-modal.css";

const SABLON_CATALOG = [
  { code: "A1", label: "Dada Kiri (Logo Kecil)" },
  { code: "A2", label: "Dada Kanan (Logo Kecil)" },
  { code: "A3", label: "Dada Tengah (Standar)" },
  { code: "A4", label: "Full Dada (A3/A4 Besar)" },
  { code: "A5", label: "Punggung Atas (Tengkuk)" },
  { code: "A6", label: "Punggung Tengah / Full" },
  { code: "A7", label: "Lengan Kiri" },
  { code: "A8", label: "Lengan Kanan" },
  { code: "A9", label: "Kerah / Ribbing" },
  { code: "A.custom", label: "Custom Posisi (Bebas / Kustomisasi Area Cetak)" },
];

const formatCurrency = (val) =>
  new Intl.NumberFormat("id-ID").format(Math.max(0, Math.round(val || 0)));

export default function EditOrderModal({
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
  const [method, setMethod] = useState(order?.method || "Sablon");
  const [sizes, setSizes] = useState(
    order?.sizes || "M (30), L (40), XL (25), 2XL (5)"
  );
  const [printPosition, setPrintPosition] = useState(
    order?.printPosition || "A.custom"
  );
  const [deadline, setDeadline] = useState(order?.deadline || "");
  const [notes, setNotes] = useState(order?.notes || "");

  const [discount, setDiscount] = useState(Number(order?.discount) || 0);
  const [discountNote, setDiscountNote] = useState(order?.discountNote || "");
  const [showPositionGuide, setShowPositionGuide] = useState(false);

  const pricing = useMemo(() => {
    const qty = Number(order?.quantity) || 100;
    const baseSubtotal =
      Number(order?.subtotal) ||
      (Number(order?.total) || 6450000) + (Number(order?.discount) || 0);
    const validDiscount = Math.min(
      Math.max(0, Number(discount) || 0),
      baseSubtotal
    );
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
  }, [order, discount]);

  if (!isOpen || !order) return null;

  const applyQuickDiscount = (type, value) => {
    if (type === "nominal") {
      setDiscount(value);
    } else if (type === "percent") {
      setDiscount(Math.round((pricing.subtotal * value) / 100));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const updatedOrder = {
      ...order,
      customer: customer.trim(),
      contact: contact.trim(),
      phone: phone.trim(),
      address: address.trim(),
      color: color.trim(),
      sleeve: sleeve.trim(),
      method: method.trim(),
      sizes: sizes.trim(),
      printPosition,
      deadline: deadline.trim(),
      notes: notes.trim(),
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      discountNote: discountNote.trim(),
      total: pricing.newTotal,
      dpPaid: pricing.dpPaid,
    };

    onSaveOrder?.(updatedOrder);
    onClose?.();
  };

  return (
    <div className="edit-modal-backdrop" onClick={onClose}>
      <div
        className="edit-modal-container"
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
                    {method || "Sablon"} • {color || "Navy Tua"} •{" "}
                    {sleeve || "Short Sleeve"}
                  </p>
                  <span>
                    Kaos {sleeve || "Short Sleeve"} • {color || "Navy"} •{" "}
                    {pricing.qty} pcs
                  </span>
                </div>
              </div>
              <span className="edit-qty-pill">{pricing.qty} pcs</span>
            </div>

            {/* BARIS 1: Warna | Tipe Sleeve | Metode */}
            <div className="edit-grid-3" style={{ marginTop: "14px" }}>
              <div className="edit-field">
                <label>Warna</label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
              </div>

              <div className="edit-field">
                <label>Tipe Sleeve</label>
                <div className="edit-input-with-tag">
                  <input
                    type="text"
                    value={sleeve}
                    onChange={(e) => setSleeve(e.target.value)}
                  />
                  {sleeve.toLowerCase().includes("short") && (
                    <span className="edit-inline-tag">Lengan Pendek</span>
                  )}
                </div>
              </div>

              <div className="edit-field">
                <label>Metode</label>
                <input
                  type="text"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                />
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
                  placeholder="M (30), L (40), XL (25)"
                />
              </div>

              <div className="edit-field">
                <div className="edit-label-row">
                  <label>Posisi Sablon / Custom (Katalog QA&apos;OS)</label>
                  <button
                    type="button"
                    className="edit-guide-btn"
                    onClick={() => setShowPositionGuide((prev) => !prev)}
                  >
                    <HelpCircle size={12} />
                    <span>Panduan Posisi Sablon</span>
                  </button>
                </div>

                <div className="edit-sablon-select-box">
                  <span className="edit-sablon-code">{printPosition}</span>
                  <select
                    value={printPosition}
                    onChange={(e) => setPrintPosition(e.target.value)}
                  >
                    {SABLON_CATALOG.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="edit-sablon-helper">
                  <span>
                    Katalog standar sablon PT QAOS Kreasi Indonesia (A1–A9 &amp;
                    A.custom)
                  </span>
                  <strong>Standar Presisi Sablon QA&apos;OS</strong>
                </div>

                {showPositionGuide && (
                  <div className="edit-guide-popover">
                    <strong>Panduan Kode Titik Cetak QA&apos;OS:</strong>
                    <p>
                      A1/A2: Dada Kiri/Kanan • A3/A4: Dada Tengah/Full • A5/A6:
                      Punggung Atas/Full • A7/A8: Lengan • A9: Kerah • A.custom:
                      Area khusus sesuai mockup.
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
                  type="number"
                  min={0}
                  max={pricing.subtotal}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value) || 0)}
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
      </div>
    </div>
  );
}