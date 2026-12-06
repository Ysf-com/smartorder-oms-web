import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";

import { motion } from "framer-motion";
import PageTransition from "../../../components/common/PageTransition";
import { item } from "../../../components/common/pageTransitionVariants";
import "../../../styles/css/order-list.css";

const INITIAL_ORDERS = [
  {
    id: "QAOS-2026-001",
    date: "20 Nov 2026",
    customer: "PT Indokoin Semesta",
    contact: "Najwa Laila Rahmani",
    product: "Kaos • Navy • 100 pcs",
    total: 6450000,
    status: "Produksi",
    deadline: "27 Nov 2026",
  },
  {
    id: "QAOS-2026-002",
    date: "22 Nov 2026",
    customer: "Komunitas Muda Berkarya",
    contact: "Nadia Putri",
    product: "Hoodie • Hitam • 60 pcs",
    total: 5400000,
    status: "Menunggu DP",
    deadline: "05 Des 2026",
  },
  {
    id: "QAOS-2026-003",
    date: "18 Nov 2026",
    customer: "CV Kreatif Nusantara",
    contact: "Rizky Ramadhan",
    product: "Polo • Putih • 150 pcs",
    total: 12750000,
    status: "Siap Dikirim",
    deadline: "26 Nov 2026",
  },
  {
    id: "QAOS-2026-004",
    date: "15 Nov 2026",
    customer: "PT Arunika Teknologi",
    contact: "Dimas A.",
    product: "Topi • Navy • 80 pcs",
    total: 3200000,
    status: "Selesai",
    deadline: "23 Nov 2026",
  },
  {
    id: "QAOS-2026-005",
    date: "24 Nov 2026",
    customer: "Event Kampus Cendekia",
    contact: "Alya Zahra",
    product: "Tote Bag • Natural • 200 pcs",
    total: 7000000,
    status: "Quotation",
    deadline: "10 Des 2026",
  },
];

const formatCurrency = (value) =>
  new Intl.NumberFormat("id-ID").format(value);

const formatTwoDigits = (value) => String(value).padStart(2, "0");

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

export default function OrderListPage({
  orders = INITIAL_ORDERS,
  onCreateOrder,
  onSelectOrder,
}) {
  const [activeTab, setActiveTab] = useState("Semua Pesanan");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua Status");
  const [page, setPage] = useState(1);

  const summaryStats = useMemo(() => {
    const totalOrders = orders.length;
    const needAction = orders.filter(
      (o) => o.status === "Quotation" || o.status === "Menunggu DP"
    ).length;
    const inProduction = orders.filter(
      (o) => o.status === "Produksi" || o.status === "Siap Dikirim"
    ).length;
    const completed = orders.filter((o) => o.status === "Selesai").length;
    const active = orders.filter((o) => o.status !== "Selesai").length;

    return {
      totalOrders,
      needAction,
      inProduction,
      completed,
      active,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const keyword = search.trim().toLowerCase();

      const matchesSearch =
        order.id.toLowerCase().includes(keyword) ||
        order.customer.toLowerCase().includes(keyword) ||
        order.contact.toLowerCase().includes(keyword) ||
        order.product.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "Semua Status" || order.status === statusFilter;

      const matchesTab =
        activeTab === "Semua Pesanan" ||
        (activeTab === "Aktif" && order.status !== "Selesai") ||
        (activeTab === "Selesai" && order.status === "Selesai");

      return matchesSearch && matchesStatus && matchesTab;
    });
  }, [orders, search, statusFilter, activeTab]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleOrders = filteredOrders.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const changeTab = (tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const changeSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const changeStatus = (value) => {
    setStatusFilter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setActiveTab("Semua Pesanan");
    setSearch("");
    setStatusFilter("Semua Status");
    setPage(1);
  };

  return (
    <PageTransition className="order-page">
      {/* 1. Muncul Pertama: Judul & Tombol Tambah */}
      <motion.div variants={item} className="order-heading">
        <div>
          <span className="order-eyebrow">ORDER MANAGEMENT</span>
          <h1>Daftar Pesanan</h1>
          <p>Kelola seluruh pesanan pelanggan dalam satu tempat.</p>
        </div>

        <button
          type="button"
          className="add-order-button"
          onClick={() => onCreateOrder?.()}
        >
          <Plus size={18} />
          Tambah Pesanan
        </button>
      </motion.div>

      {/* 2. Muncul Kedua: Kartu Ringkasan KPI */}
      <motion.section variants={item} className="order-summary">
        <div className="summary-card">
          <span>Total pesanan</span>
          <strong>{formatTwoDigits(summaryStats.totalOrders)}</strong>
        </div>
        <div className="summary-card">
          <span>Perlu diproses</span>
          <strong>{formatTwoDigits(summaryStats.needAction)}</strong>
        </div>
        <div className="summary-card">
          <span>Dalam produksi</span>
          <strong>{formatTwoDigits(summaryStats.inProduction)}</strong>
        </div>
        <div className="summary-card">
          <span>Selesai bulan ini</span>
          <strong>{formatTwoDigits(summaryStats.completed)}</strong>
        </div>
      </motion.section>

      {/* 3. Muncul Ketiga: Tabel & Filter Pesanan */}
      <motion.section variants={item} className="order-table-card">
        <div className="order-toolbar">
          <div className="order-tabs">
            {[
              { label: "Semua Pesanan", count: summaryStats.totalOrders },
              { label: "Aktif", count: summaryStats.active },
              { label: "Selesai", count: summaryStats.completed },
            ].map((tab) => (
              <button
                type="button"
                key={tab.label}
                className={`order-tab ${
                  activeTab === tab.label ? "selected" : ""
                }`}
                onClick={() => changeTab(tab.label)}
              >
                {tab.label}
                <span>{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="order-controls">
            <div className="order-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => changeSearch(e.target.value)}
                placeholder="Cari pesanan..."
              />
            </div>

            <div className="status-select-wrap">
              <select
                value={statusFilter}
                onChange={(e) => changeStatus(e.target.value)}
                aria-label="Filter status"
              >
                <option>Semua Status</option>
                <option>Quotation</option>
                <option>Menunggu DP</option>
                <option>Produksi</option>
                <option>Siap Dikirim</option>
                <option>Selesai</option>
              </select>
              <ChevronDown size={15} />
            </div>

            <button
              type="button"
              className="filter-button"
              onClick={resetFilters}
              title="Reset semua filter"
            >
              <SlidersHorizontal size={15} />
              Reset
            </button>
          </div>
        </div>

        <div className="order-table-scroll">
          <table className="order-table">
            <thead>
              <tr>
                <th>ID PESANAN</th>
                <th>PELANGGAN</th>
                <th>PRODUK</th>
                <th>TOTAL</th>
                <th>STATUS</th>
                <th>TENGGAT WAKTU</th>
                <th>AKSI</th>
              </tr>
            </thead>

            <tbody>
              {visibleOrders.length > 0 ? (
                visibleOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong className="order-id">
                        {order.id.slice(0, 10)}-
                        <br />
                        {order.id.slice(10)}
                      </strong>
                      <span className="cell-subtext">{order.date}</span>
                    </td>

                    <td>
                      <strong className="customer-name">
                        {order.customer}
                      </strong>
                      <span className="cell-subtext">{order.contact}</span>
                    </td>

                    <td className="product-cell">{order.product}</td>

                    <td>
                      <strong className="order-total">
                        Rp {formatCurrency(order.total)}
                      </strong>
                    </td>

                    <td>
                      <StatusBadge status={order.status} />
                    </td>

                    <td className="deadline-cell">
                      {order.deadline.split(" ").slice(0, 2).join(" ")} {order.deadline.split(" ")[2]}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="detail-button"
                        onClick={() => onSelectOrder?.(order)}
                        aria-label={`Lihat detail ${order.id}`}
                        title="Lihat detail pesanan"
                      >
                        <ChevronRight size={17} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="empty-orders">
                    Pesanan tidak ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="order-pagination">
          <span>
            Menampilkan {visibleOrders.length} dari {filteredOrders.length}{" "}
            pesanan
          </span>

          <div className="pagination-buttons">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage((current) => current - 1)}
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={16} />
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (number) => (
                <button
                  type="button"
                  key={number}
                  className={safePage === number ? "current-page" : ""}
                  onClick={() => setPage(number)}
                >
                  {number}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setPage((current) => current + 1)}
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </motion.section>

      {/* 4. Muncul Keempat: Footer */}
      <motion.footer variants={item} className="order-footer">
        <span>© 2026 SmartOrder OMS</span>
        <span>PT QA'OS Kreasi Indonesia</span>
      </motion.footer>
    </PageTransition>
  );
}