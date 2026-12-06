import { useState, useMemo } from "react";
import {
  X,
  FileText,
  CreditCard,
  CheckCircle2,
  Truck,
  Check,
} from "lucide-react";
import "../../../styles/css/document-modal.css";

const DOC_TYPES = [
  {
    key: "quotation",
    prefix: "QTN",
    title: "Quotation",
    desc: "Penawaran harga awal untuk konfirmasi spesifikasi pesanan.",
    icon: FileText,
    defaultNote:
      "DP minimal 50% sebelum produksi. Masa berlaku penawaran 14 hari kerja.",
  },
  {
    key: "invoice_dp",
    prefix: "INV-DP",
    title: "Invoice DP",
    desc: "Tagihan uang muka (down payment) pesanan masuk produksi.",
    icon: CreditCard,
    defaultNote:
      "Pembayaran DP 50% ditransfer ke BCA 0954626713 a.n. Muhamad Fahmi Fikri.",
  },
  {
    key: "invoice_pelunasan",
    prefix: "INV",
    title: "Invoice Pelunasan",
    desc: "Tagihan sisa pelunasan pesanan yang selesai dan siap kirim.",
    icon: CheckCircle2,
    defaultNote:
      "Pelunasan sisa tagihan maksimal TOP 7-14 hari setelah barang diterima.",
  },
  {
    key: "surat_jalan",
    prefix: "SJ",
    title: "Surat Jalan",
    desc: "Dokumen pengantar serah terima barang ke kurir/pelanggan.",
    icon: Truck,
    defaultNote:
      "Mohon periksa kelengkapan & kesesuaian jumlah fisik barang sebelum menandatangani surat jalan.",
  },
];

const formatCurrency = (val) =>
  new Intl.NumberFormat("id-ID").format(val || 0);

export default function CreateDocumentModal({
  isOpen,
  onClose,
  orders = [],
  defaultOrderId = "",
  onSubmitDocument,
}) {
  const [selectedType, setSelectedType] = useState("quotation");
  const [selectedOrderId, setSelectedOrderId] = useState(
    defaultOrderId || orders[0]?.id || "QAOS-2026-001"
  );
  const [issueDate, setIssueDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [dueDate, setDueDate] = useState(() => {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek.toISOString().split("T")[0];
  });
  const [notes, setNotes] = useState("");
  const [includeSignature, setIncludeSignature] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeDocMeta = useMemo(
    () => DOC_TYPES.find((d) => d.key === selectedType) || DOC_TYPES[0],
    [selectedType]
  );

  const selectedOrder = useMemo(
    () =>
      orders.find((o) => o.id === selectedOrderId) || {
        id: "QAOS-2026-001",
        customer: "PT Indokoin Semesta",
        contact: "Bpk. Haryanto",
        phone: "0812-1314-1516",
        productName: "Kaos Cotton Combed 30s",
        quantity: 100,
        total: 6450000,
        status: "Produksi",
      },
    [orders, selectedOrderId]
  );

  // Generate nomor dokumen otomatis sesuai tipe
  const docNumber = useMemo(() => {
    const year = new Date().getFullYear();
    const seq = String((orders.length || 4) + 1).padStart(3, "0");
    return `${activeDocMeta.prefix}-${year}-${seq}`;
  }, [activeDocMeta, orders.length]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      document_number: docNumber,
      type: selectedType,
      type_label: activeDocMeta.title,
      order_id: selectedOrder.id,
      order: selectedOrder,
      issue_date: issueDate,
      due_date: dueDate,
      notes: notes.trim() || activeDocMeta.defaultNote,
      include_signature: includeSignature,
    };

    try {
      await onSubmitDocument?.(payload);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="doc-modal-backdrop" onClick={onClose}>
      <div
        className="doc-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="doc-modal-header">
          <div>
            <h2>Buat Dokumen Baru</h2>
            <p>
              Pilih jenis dokumen dan hubungkan dengan pesanan terkait untuk
              pembuatan otomatis.
            </p>
          </div>
          <button
            type="button"
            className="doc-modal-close"
            onClick={onClose}
            aria-label="Tutup"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* 1. PILIH JENIS DOKUMEN */}
          <div className="doc-section">
            <label className="doc-section-label">
              1. PILIH JENIS DOKUMEN <span>*</span>
            </label>

            <div className="doc-type-grid">
              {DOC_TYPES.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedType === item.key;

                return (
                  <button
                    type="button"
                    key={item.key}
                    className={`doc-type-card ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedType(item.key)}
                  >
                    <div className="doc-type-top">
                      <div className="doc-type-icon">
                        <Icon size={16} />
                      </div>
                      <span className="doc-type-radio">
                        {isSelected && <span className="doc-type-radio-dot" />}
                      </span>
                    </div>

                    <strong>{item.title}</strong>
                    <p>{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. HUBUNGKAN KE PESANAN */}
          <div className="doc-section">
            <label className="doc-section-label" htmlFor="doc-order-select">
              2. HUBUNGKAN KE PESANAN <span>*</span>
            </label>

            <select
              id="doc-order-select"
              className="doc-select-order"
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
            >
              {(orders.length > 0 ? orders : [selectedOrder]).map((ord) => (
                <option key={ord.id} value={ord.id}>
                  {ord.id} — {ord.customer} ({ord.productName} • {ord.quantity}{" "}
                  pcs)
                </option>
              ))}
            </select>

            {/* PREVIEW RINGKASAN PO */}
            <div className="doc-po-preview">
              <div className="doc-po-left">
                <div className="doc-po-badge">PO</div>
                <div>
                  <strong>{selectedOrder.customer}</strong>
                  <span>
                    WhatsApp: {selectedOrder.phone} • PIC:{" "}
                    {selectedOrder.contact}
                  </span>
                </div>
              </div>

              <div className="doc-po-right">
                <div>
                  <small>TOTAL NILAI PO</small>
                  <strong>Rp {formatCurrency(selectedOrder.total)}</strong>
                </div>
                <div>
                  <small>STATUS</small>
                  <span className="doc-po-status">
                    • {selectedOrder.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. PENGATURAN DETAIL DOKUMEN */}
          <div className="doc-section">
            <label className="doc-section-label">
              3. PENGATURAN DETAIL DOKUMEN
            </label>

            <div className="doc-detail-grid">
              <div className="doc-field">
                <label>Nomor Dokumen</label>
                <input type="text" value={docNumber} readOnly />
              </div>

              <div className="doc-field">
                <label>Tanggal Terbit</label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  required
                />
              </div>

              <div className="doc-field">
                <label>Masa Berlaku / Tempo</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="doc-field" style={{ marginTop: "12px" }}>
              <label>Catatan / Ketentuan Dokumen (Opsional)</label>
              <textarea
                rows={2}
                placeholder={activeDocMeta.defaultNote}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {/* OPSI TANDA TANGAN & STEMPEL DIGITAL */}
            <div className="doc-field" style={{ marginTop: "12px" }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                  fontWeight: 600,
                  color: "#171B2B",
                  marginBottom: 0,
                }}
              >
                <input
                  type="checkbox"
                  checked={includeSignature}
                  onChange={(e) => setIncludeSignature(e.target.checked)}
                  style={{
                    width: "16px",
                    height: "16px",
                    accentColor: "#362D80",
                    cursor: "pointer",
                  }}
                />
                <span>Sertakan Tanda Tangan & Stempel Digital Direktur</span>
              </label>
            </div>
          </div>

          {/* FOOTER */}
          <div className="doc-modal-footer">
            <button
              type="button"
              className="btn-doc-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </button>

            <button
              type="submit"
              className="btn-doc-submit"
              disabled={isSubmitting}
            >
              <Check size={15} />
              {isSubmitting ? "Membuat Dokumen..." : "Terbitkan & Buat Dokumen"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}