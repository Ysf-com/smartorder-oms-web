import { useState, useEffect, useRef } from "react";
import {
  ChevronRight,
  Calendar,
  Bell,
  CheckCheck,
  ShoppingBag,
  Clock,
  CreditCard,
  Menu,
} from "lucide-react";
import { formatIndonesianDate } from "../../utils/formatDate";
import "../../styles/css/topbar.css";

const INITIAL_NOTIFICATIONS = [
  {
    id: 1,
    type: "payment",
    title: "Pembayaran DP Diterima",
    desc: "PT Indokoin Semesta (QAOS-2026-001) telah melunasi DP 50%.",
    time: "10 menit lalu",
    unread: true,
  },
  {
    id: 2,
    type: "deadline",
    title: "Pengingat Deadline Produksi",
    desc: "Pesanan QAOS-2026-003 (CV Kreatif Nusantara) jatuh tempo besok.",
    time: "1 jam lalu",
    unread: true,
  },
  {
    id: 3,
    type: "order",
    title: "Pesanan Baru Masuk",
    desc: "Event Kampus Cendekia meminta Quotation untuk 200 pcs Tote Bag.",
    time: "3 jam lalu",
    unread: false,
  },
];

export default function Topbar({ activeMenu = "Pesanan", onOpenMobileMenu }) {
  const [currentDate, setCurrentDate] = useState(() =>
    formatIndonesianDate(new Date())
  );
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const notifWrapperRef = useRef(null);

  const unreadCount = notifications.filter((item) => item.unread).length;

  // Update tanggal real-time
  useEffect(() => {
    const timer = setInterval(() => {
      const updatedDate = formatIndonesianDate(new Date());
      setCurrentDate((prevDate) =>
        prevDate !== updatedDate ? updatedDate : prevDate
      );
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Tutup dropdown notifikasi jika klik di luar panel
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notifWrapperRef.current &&
        !notifWrapperRef.current.contains(event.target)
      ) {
        setIsNotifOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) =>
      prev.map((item) => ({ ...item, unread: false }))
    );
  };

  const getNotifIcon = (type) => {
    if (type === "payment") return <CreditCard size={15} />;
    if (type === "deadline") return <Clock size={15} />;
    return <ShoppingBag size={15} />;
  };

  return (
    <header className="topbar">
      {/* KIRI: Tombol Menu Mobile + Breadcrumb */}
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-mobile-menu"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
        >
          <Menu size={18} />
        </button>

        <span className="breadcrumb-parent">Workspace</span>
        <ChevronRight size={13} strokeWidth={2} className="breadcrumb-arrow" />
        <span className="breadcrumb-current">{activeMenu}</span>
      </div>

      {/* KANAN: Tanggal, Notifikasi, Divider, Profil */}
      <div className="topbar-right">
        <div className="topbar-date">
          <Calendar size={14} strokeWidth={1.8} />
          <span>{currentDate}</span>
        </div>

        {/* WRAPPER NOTIFIKASI + DROPDOWN */}
        <div className="topbar-notif-wrapper" ref={notifWrapperRef}>
          <button
            type="button"
            className={`topbar-notif ${isNotifOpen ? "active" : ""}`}
            aria-label="Notifikasi"
            onClick={() => setIsNotifOpen((prev) => !prev)}
          >
            <Bell size={16} strokeWidth={1.8} />
            {unreadCount > 0 && <span className="topbar-notif-dot" />}
          </button>

          {isNotifOpen && (
            <div className="notif-dropdown">
              <div className="notif-dropdown-header">
                <div className="notif-header-title">
                  <strong>Notifikasi</strong>
                  {unreadCount > 0 && (
                    <span className="notif-badge-count">{unreadCount} baru</span>
                  )}
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notif-mark-all"
                    onClick={handleMarkAllAsRead}
                  >
                    <CheckCheck size={13} />
                    Tandai dibaca
                  </button>
                )}
              </div>

              <div className="notif-dropdown-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty">Belum ada notifikasi baru.</div>
                ) : (
                  notifications.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`notif-item ${item.unread ? "unread" : ""}`}
                      onClick={() => handleMarkAsRead(item.id)}
                    >
                      <div className={`notif-item-icon ${item.type}`}>
                        {getNotifIcon(item.type)}
                      </div>

                      <div className="notif-item-content">
                        <div className="notif-item-top">
                          <strong>{item.title}</strong>
                          {item.unread && <span className="notif-item-dot" />}
                        </div>
                        <p>{item.desc}</p>
                        <span className="notif-item-time">{item.time}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="topbar-separator" />

        <div className="topbar-profile">
          <div className="topbar-avatar">A</div>
          <div className="topbar-user">
            <strong>Admin QA&apos;OS</strong>
            <span>Administrator</span>
          </div>
        </div>
      </div>
    </header>
  );
}