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
import { useAuth } from "../../context/useAuth";
import "../../styles/css/topbar.css";

import { orderApi } from "../../services/orderService";

function getReadNotificationIds(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

export default function Topbar({ activeMenu = "Pesanan", onOpenMobileMenu, onSelectOrder }) {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(() =>
    formatIndonesianDate(new Date())
  );
  const readStorageKey = `smartorder_oms_read_notifications_${user?.id || user?.email || "user"}`;
  const [notifications, setNotifications] = useState([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const notifWrapperRef = useRef(null);

  const unreadCount = notifications.filter((item) => item.unread).length;

  useEffect(() => {
    let isActive = true;
    const loadNotifications = async () => {
      try {
        const rows = await orderApi.getNotifications();
        if (!isActive) return;
        const readIds = getReadNotificationIds(readStorageKey);
        const activeIds = new Set(rows.map((item) => item.id));
        for (const id of readIds) {
          if (!activeIds.has(id)) readIds.delete(id);
        }
        localStorage.setItem(readStorageKey, JSON.stringify([...readIds]));
        setNotifications(rows.map((item) => ({ ...item, unread: !readIds.has(item.id) })));
      } catch (error) {
        console.error("Gagal memuat notifikasi deadline:", error);
      }
    };

    loadNotifications();
    const timer = setInterval(loadNotifications, 5 * 60 * 1000);
    return () => {
      isActive = false;
      clearInterval(timer);
    };
  }, [readStorageKey]);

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
    const readIds = getReadNotificationIds(readStorageKey);
    readIds.add(id);
    localStorage.setItem(readStorageKey, JSON.stringify([...readIds]));
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );
  };

  const handleMarkAllAsRead = () => {
    const readIds = getReadNotificationIds(readStorageKey);
    notifications.forEach((item) => readIds.add(item.id));
    localStorage.setItem(readStorageKey, JSON.stringify([...readIds]));
    setNotifications((prev) =>
      prev.map((item) => ({ ...item, unread: false }))
    );
  };

  const handleNotificationClick = (item) => {
    handleMarkAsRead(item.id);
    setIsNotifOpen(false);
    onSelectOrder?.(item.orderId);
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
                      onClick={() => handleNotificationClick(item)}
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
          <div className="topbar-avatar">
            {user?.avatar_data_url ? (
              <img src={user.avatar_data_url} alt="" />
            ) : (
              String(user?.username || "A").trim().charAt(0).toLocaleUpperCase("id-ID") || "A"
            )}
          </div>
          <div className="topbar-user">
            <strong>{user?.username || "Admin QA'OS"}</strong>
            <span>{user?.role === "OWNER" ? "Owner" : "Administrator"}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
