import { useState } from "react";
import {
  ArrowLeft,
  Pencil,
  FileText,
  Phone,
  Building2,
  MapPin,
  Package,
  Clock,
  Sparkles,
  Check,
  Circle,
  ArrowRight,
  X,
  Receipt,
} from "lucide-react";
import { motion } from "framer-motion";
import PageTransition from "../../../components/common/PageTransition";
import { item } from "../../../components/common/pageTransitionVariants";
import ActionFeedbackModal from "../../../components/common/ActionFeedbackModal";
import CreateDocumentModal from "../../documents/components/createDocumentModal";
import {
  createDocumentApi,
  downloadDocumentPdfApi,
} from "../../../services/documentService";
import EditOrderModal from "../components/EditOrderModal";
import "../../../styles/css/order-detail.css";

const STATUS_STEPS = [
  { key: "Quotation", title: "Quotation diterbitkan", desc: "Penawaran harga disetujui" },
  { key: "Menunggu DP", title: "Pembayaran DP diverifikasi", desc: "Minimal DP 50% tercatat" },
  { key: "Produksi", title: "Proses produksi", desc: "Sedang dikerjakan tim produksi" },
  { key: "Siap Dikirim", title: "Siap dikirim", desc: "QC selesai, siap pengiriman" },
  { key: "Selesai", title: "Pesanan selesai", desc: "Barang diterima & pelunasan beres" },
];

const formatCurrency = (value) =>
  new Intl.NumberFormat("id-ID").format(value || 0);

function StatusBadge({ status }) {
  const statusClass = {
    Produksi: "production",
    "Menunggu DP": "waiting",
    "Siap Dikirim": "ready",
    Selesai: "completed",
    Quotation: "quotation",
  };

  return (
    <span className={`order-status ${statusClass[status] || ""}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}

export default function OrderDetailPage({ order, onBack, onUpdateOrder }) {
  const initialData = {
    id: order?.id || "QAOS-2026-001",
    date: order?.date || "20 Nov 2026",
    customer: order?.customer || "PT Indokoin Semesta",
    contact: order?.contact || "Yudha Pratama",
    phone: order?.phone || "0812-1314-1516",
    address: order?.address || "Sequis Tower Lt. 7, Jakarta Selatan",
    productName: order?.productName || "Kaos Cotton Combed 30s",
    method: order?.method || "Sablon",
    color: order?.color || "Navy Tua",
    sleeveType: order?.sleeveType || "Short Sleeve",
    sleeveDesc: order?.sleeveDesc || "Lengan Pendek",
    sizes: order?.sizes || "M (30), L (40), XL (25), 2XL (5)",
    printPosition: order?.printPosition || "A.custom",
    customPosition:
      order?.customPosition || "Custom Posisi (Bebas / Kustomisasi Area Cetak)",
    quantity: order?.quantity || 100,
    notes:
      order?.notes ||
      "Untuk acara gathering perusahaan akhir bulan. Sablon rubber presisi tajam.",
    subtotal: order?.subtotal || 6550000,
    discount: order?.discount || 100000,
    discountNote: order?.discountNote || "",
    total: order?.total || 6450000,
    dpPaid: order?.dpPaid || 3225000,
    status: order?.status || "Produksi",
    deadline: order?.deadline || "27 Nov 2026",
    aiEstimationDays: order?.aiEstimationDays || 7,
    aiFinishDate: order?.aiFinishDate || "26 Nov 2026",
    aiDiffText: order?.aiDiffText || "1 hari sebelum deadline",
    aiQueueLoad:
      order?.aiQueueLoad || "Normal (100 pcs Sablon Kaos Short Sleeve)",
  };

  const [currentOrder, setCurrentOrder] = useState(initialData);
  const [activeModal, setActiveModal] = useState(null); // "status" | "edit" | "document" | "payment"
  const [selectedStatus, setSelectedStatus] = useState(initialData.status);

  const [feedback, setFeedback] = useState({
    isOpen: false,
    variant: "success",
    title: "",
    message: "",
    badgeText: "",
  });

  const showFeedbackModal = (variant, title, message, badgeText = "") => {
    setFeedback({
      isOpen: true,
      variant,
      title,
      message,
      badgeText,
    });
  };

  const remainingPayment = Math.max(0, currentOrder.total - currentOrder.dpPaid);
  const paymentProgress =
    currentOrder.total > 0
      ? Math.min(100, Math.round((currentOrder.dpPaid / currentOrder.total) * 100))
      : 0;

  const currentStepIndex = STATUS_STEPS.findIndex(
    (s) => s.key === currentOrder.status
  );

  const handleStatusChange = (newStatus) => {
    const updated = {
      ...currentOrder,
      status: newStatus,
      dpPaid:
        newStatus === "Selesai" ? currentOrder.total : currentOrder.dpPaid,
    };
    setCurrentOrder(updated);
    onUpdateOrder?.(updated);
    setActiveModal(null);

    showFeedbackModal(
      "success",
      "Status Pesanan Diperbarui!",
      `Tahapan produksi pesanan ${currentOrder.id} kini berada pada status "${newStatus}".`,
      newStatus
    );
  };

  const handleSaveEditOrder = (updatedFromModal) => {
    const mergedOrder = {
      ...currentOrder,
      ...updatedFromModal,
      sleeveType: updatedFromModal.sleeve || currentOrder.sleeveType,
      sleeveDesc: (updatedFromModal.sleeve || "")
        .toLowerCase()
        .includes("short")
        ? "Lengan Pendek"
        : (updatedFromModal.sleeve || "").toLowerCase().includes("long")
        ? "Lengan Panjang"
        : "",
      customPosition:
        updatedFromModal.printPosition === "A.custom"
          ? "Custom Posisi (Bebas / Kustomisasi Area Cetak)"
          : `Katalog Posisi ${updatedFromModal.printPosition}`,
    };

    setCurrentOrder(mergedOrder);
    onUpdateOrder?.(mergedOrder);
    setActiveModal(null);

    showFeedbackModal(
      "success",
      "Perubahan Pesanan Disimpan!",
      "Informasi pelanggan, spesifikasi item sablon, dan penyesuaian tagihan telah berhasil diperbarui.",
      currentOrder.id
    );
  };

  const handleCreateDocument = async (payload) => {
    try {
      const result = await createDocumentApi(payload);
      setActiveModal(null);

      showFeedbackModal(
        "success",
        "Dokumen Berhasil Diterbitkan!",
        `Dokumen PDF "${result.document.document_number}.pdf" telah dibuat dan otomatis terunduh ke perangkat Anda.`,
        result.document.document_number
      );

      await downloadDocumentPdfApi(
        result.document.id,
        result.document.document_number,
        payload.include_signature
      );
    } catch (err) {
      setActiveModal(null);
      showFeedbackModal(
        "danger",
        "Gagal Menerbitkan Dokumen",
        err.message || "Terjadi kendala saat membuat dokumen PDF. Silakan coba kembali."
      );
    }
  };

  return (
    <PageTransition className="detail-page">
      {/* 1. Navigasi Atas & Tombol Aksi */}
      <motion.div variants={item} className="detail-top-nav">
        <button
          type="button"
          className="back-link-button"
          onClick={() => onBack?.()}
        >
          <ArrowLeft size={16} />
          Kembali ke daftar pesanan
        </button>

        <div className="detail-top-actions">
          <button
            type="button"
            className="btn-outline-edit"
            onClick={() => setActiveModal("edit")}
          >
            <Pencil size={14} />
            Edit
          </button>

          <button
            type="button"
            className="btn-primary-doc"
            onClick={() => setActiveModal("document")}
          >
            <FileText size={15} />
            Buat Dokumen
          </button>
        </div>
      </motion.div>

      {/* 2. Judul ID Pesanan & Badge Status */}
      <motion.div variants={item} className="detail-header-row">
        <div>
          <span className="order-eyebrow">ORDER DETAIL</span>
          <h1>{currentOrder.id}</h1>
          <p className="detail-subtitle">
            Dibuat pada {currentOrder.date} • Terakhir diperbarui hari ini
          </p>
        </div>

        <StatusBadge status={currentOrder.status} />
      </motion.div>

      {/* 3. Konten Utama 2 Kolom */}
      <motion.div variants={item} className="detail-grid">
        {/* KOLOM KIRI */}
        <div className="detail-col-left">
          {/* Card Informasi Pelanggan */}
          <section className="detail-card">
            <div className="detail-card-head">
              <div>
                <h2>Informasi pelanggan</h2>
                <p>Identitas dan informasi kontak pemesan</p>
              </div>
            </div>

            <div className="customer-profile-box">
              <div className="customer-initial">
                {currentOrder.customer.charAt(0).toUpperCase()}
              </div>
              <div>
                <strong>{currentOrder.customer}</strong>
                <span>{currentOrder.contact}</span>
              </div>
            </div>

            <div className="customer-meta-grid">
              <div className="meta-item">
                <Phone size={15} className="meta-icon" />
                <div>
                  <span className="meta-label">Nomor WhatsApp</span>
                  <span className="meta-value">{currentOrder.phone}</span>
                </div>
              </div>

              <div className="meta-item">
                <Building2 size={15} className="meta-icon" />
                <div>
                  <span className="meta-label">Perusahaan / Instansi</span>
                  <span className="meta-value">{currentOrder.customer}</span>
                </div>
              </div>

              <div className="meta-item full-span">
                <MapPin size={15} className="meta-icon" />
                <div>
                  <span className="meta-label">Alamat Pengiriman</span>
                  <span className="meta-value">{currentOrder.address}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Card Rincian Produk */}
          <section className="detail-card">
            <div className="detail-card-head">
              <div>
                <h2>Rincian produk</h2>
                <p>Produk dan spesifikasi pesanan</p>
              </div>
              <span className="pill-qty">{currentOrder.quantity} pcs</span>
            </div>

            <div className="product-highlight-box">
              <div className="product-highlight-left">
                <div className="product-icon-box">
                  <Package size={18} />
                </div>
                <div>
                  <strong>{currentOrder.productName}</strong>
                  <span>
                    {currentOrder.method} • {currentOrder.color} •{" "}
                    {currentOrder.sleeveType}
                  </span>
                </div>
              </div>
              <span className="product-highlight-qty">
                {currentOrder.quantity} pcs
              </span>
            </div>

            <div className="spec-grid">
              <div>
                <span className="meta-label">Warna</span>
                <span className="meta-value">{currentOrder.color}</span>
              </div>
              <div>
                <span className="meta-label">Tipe Sleeve</span>
                <span className="meta-value">
                  {currentOrder.sleeveType}{" "}
                  <small style={{ color: "#8D98A7", fontWeight: 500 }}>
                    {currentOrder.sleeveDesc}
                  </small>
                </span>
              </div>
              <div>
                <span className="meta-label">Metode</span>
                <span className="meta-value">{currentOrder.method}</span>
              </div>

              <div>
                <span className="meta-label">Ukuran</span>
                <span className="meta-value">{currentOrder.sizes}</span>
              </div>
              <div className="span-2">
                <span className="meta-label">Posisi Sablon / Custom</span>
                <span className="meta-value">
                  <span className="spec-badge-a2">
                    {currentOrder.printPosition || "A2"}
                  </span>
                  {currentOrder.customPosition}
                </span>
              </div>

              <div>
                <span className="meta-label">Deadline</span>
                <span className="meta-value">{currentOrder.deadline}</span>
              </div>
            </div>

            <div className="notes-box">
              <span className="meta-label">Catatan pesanan</span>
              <p>{currentOrder.notes}</p>
            </div>
          </section>

          {/* Card Order Tracker */}
          <section className="detail-card">
            <div className="detail-card-head">
              <div>
                <h2>Order Tracker</h2>
                <p>Riwayat tahapan pengerjaan pesanan</p>
              </div>

              <button
                type="button"
                className="tracker-update-btn"
                onClick={() => {
                  setSelectedStatus(currentOrder.status);
                  setActiveModal("status");
                }}
              >
                Perbarui status
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="tracker-list">
              <div className="tracker-step done">
                <div className="tracker-step-left">
                  <div className="tracker-line" />
                  <div className="tracker-dot">
                    <Check size={12} strokeWidth={3} />
                  </div>
                  <div className="tracker-step-info">
                    <strong>Pesanan dibuat</strong>
                    <span>{currentOrder.date}</span>
                  </div>
                </div>
                <span className="tracker-tag">Awal</span>
              </div>

              {STATUS_STEPS.map((step, index) => {
                const isDone = index <= currentStepIndex;
                return (
                  <div
                    key={step.key}
                    className={`tracker-step ${isDone ? "done" : "pending"}`}
                  >
                    <div className="tracker-step-left">
                      {index < STATUS_STEPS.length - 1 && (
                        <div className="tracker-line" />
                      )}
                      <div className="tracker-dot">
                        {isDone ? (
                          <Check size={12} strokeWidth={3} />
                        ) : (
                          <Circle size={8} />
                        )}
                      </div>
                      <div className="tracker-step-info">
                        <strong>{step.title}</strong>
                        <span>{isDone ? step.desc : "Menunggu"}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* KOLOM KANAN */}
        <div className="detail-col-right">
          {/* Card Ringkasan Pembayaran */}
          <section className="detail-card">
            <div className="detail-card-head">
              <div>
                <h2>Ringkasan pembayaran</h2>
                <p>Informasi tagihan pesanan</p>
              </div>
              <Receipt size={18} color="#8D98A7" />
            </div>

            <span className="payment-total-label">Total tagihan</span>
            <strong className="payment-total-amount">
              Rp {formatCurrency(currentOrder.total)}
            </strong>

            <div className="payment-breakdown">
              <div className="payment-row">
                <span>Subtotal</span>
                <strong>Rp {formatCurrency(currentOrder.subtotal)}</strong>
              </div>
              <div className="payment-row">
                <span>Diskon</span>
                <strong className="discount">
                  - Rp {formatCurrency(currentOrder.discount)}
                </strong>
              </div>
              <div className="payment-row">
                <span>DP diterima</span>
                <strong>Rp {formatCurrency(currentOrder.dpPaid)}</strong>
              </div>
            </div>

            <div className="progress-section">
              <div className="progress-head">
                <span>Progress pembayaran</span>
                <span>{paymentProgress}%</span>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${paymentProgress}%` }}
                />
              </div>
            </div>

            <div className="remaining-box">
              <span>Sisa pembayaran</span>
              <strong>Rp {formatCurrency(remainingPayment)}</strong>
            </div>

            <button
              type="button"
              className="btn-full-secondary"
              onClick={() => setActiveModal("payment")}
            >
              Lihat riwayat pembayaran
            </button>
          </section>

          {/* Card Deadline Pesanan */}
          <section className="detail-card">
            <div className="card-title-with-icon">
              <Clock size={15} color="#E9A23B" />
              <span>Deadline pesanan</span>
            </div>
            <strong className="deadline-date-big">
              {currentOrder.deadline}
            </strong>
            <p className="deadline-hint">
              Pastikan proses produksi sesuai jadwal.
            </p>
          </section>

          {/* Card Prediksi Waktu Produksi (AI) */}
          <section className="detail-card">
            <div className="ai-card-header">
              <div className="ai-title">
                <Sparkles size={16} color="#20B77E" />
                <span>Prediksi Waktu Produksi</span>
              </div>
              <span className="ai-badge-ontime">• Tepat Waktu</span>
            </div>

            <span className="ai-est-label">
              Estimasi Pengerjaan (AI Estimation)
            </span>
            <strong className="ai-est-days">
              {currentOrder.aiEstimationDays} Hari Kerja
            </strong>
            <p className="ai-est-finish">
              Selesai pada {currentOrder.aiFinishDate} •{" "}
              <strong>{currentOrder.aiDiffText}</strong>
            </p>

            <div className="ai-load-note">
              Beban antrean: {currentOrder.aiQueueLoad}
            </div>
          </section>
        </div>
      </motion.div>

      {/* ================= MODALS ================= */}

      {/* 1. Modal Perbarui Status */}
      {activeModal === "status" && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div
            className="modal-card modal-status-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-status-header">
              <div>
                <h3>Perbarui status pesanan</h3>
                <p>Pilih status terbaru sesuai kondisi pesanan.</p>
              </div>

              <button
                type="button"
                className="modal-close-square"
                onClick={() => setActiveModal(null)}
                aria-label="Tutup modal"
              >
                <X size={15} />
              </button>
            </div>

            <div className="status-select-group">
              <label htmlFor="order-status-select">Status pesanan</label>
              <div className="select-wrapper">
                <select
                  id="order-status-select"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  {STATUS_STEPS.map((step) => (
                    <option key={step.key} value={step.key}>
                      {step.key}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="modal-status-footer">
              <button
                type="button"
                className="btn-status-cancel"
                onClick={() => setActiveModal(null)}
              >
                Batal
              </button>

              <button
                type="button"
                className="btn-status-save"
                onClick={() => handleStatusChange(selectedStatus)}
              >
                Simpan Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Modal Buat Dokumen */}
      <CreateDocumentModal
        isOpen={activeModal === "document"}
        onClose={() => setActiveModal(null)}
        orders={[currentOrder]}
        defaultOrderId={currentOrder.id}
        onSubmitDocument={handleCreateDocument}
      />

      {/* 3. Modal Edit Detail Pesanan */}
      <EditOrderModal
        key={activeModal === "edit" ? currentOrder.id : "closed"}
        isOpen={activeModal === "edit"}
        onClose={() => setActiveModal(null)}
        order={{
          ...currentOrder,
          sleeve: currentOrder.sleeveType,
        }}
        onSaveOrder={handleSaveEditOrder}
      />

      {/* 4. Modal Riwayat Pembayaran */}
      {activeModal === "payment" && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Riwayat Pembayaran</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setActiveModal(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="doc-option-list">
              <div className="doc-option-item">
                <div>
                  <strong>Pembayaran Uang Muka (DP 50%)</strong>
                  <span>Terverifikasi • {currentOrder.date}</span>
                </div>
                <strong style={{ color: "#16A36A" }}>
                  Rp {formatCurrency(currentOrder.dpPaid)}
                </strong>
              </div>
              <div className="doc-option-item">
                <div>
                  <strong>Pelunasan Sisa Tagihan</strong>
                  <span>
                    {remainingPayment === 0
                      ? "Lunas"
                      : "Menunggu pelunasan (TOP 7-14 hari)"}
                  </span>
                </div>
                <strong>Rp {formatCurrency(remainingPayment)}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Modal Feedback Interaktif (Centang Hijau / Error) */}
      <ActionFeedbackModal
        isOpen={feedback.isOpen}
        onClose={() => setFeedback((prev) => ({ ...prev, isOpen: false }))}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        badgeText={feedback.badgeText}
      />
    </PageTransition>
  );
}