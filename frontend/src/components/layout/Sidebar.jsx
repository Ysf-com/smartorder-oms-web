import { useState } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  FileText,
  Package,
  Settings,
  LogOut,
  CircleHelp,
  ExternalLink,
  ChevronLeft,
  X,
} from "lucide-react";
import logoQaos from "../../assets/logo-qaos.png";

const mainMenus = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Pesanan", icon: ShoppingBag, count: 5 },
  { label: "Dokumen", icon: FileText },
  { label: "Katalog Produk", icon: Package },
];

export default function Sidebar({
  activeMenu,
  onMenuChange,
  isMobileOpen = false,
  onCloseMobile,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <>
      {/* BACKDROP GELAP UNTUK MOBILE */}
      {isMobileOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isCollapsed ? "collapsed" : ""} ${
          isMobileOpen ? "mobile-open" : ""
        }`}
      >
        {/* TOMBOL BUKA-TUTUP SIDEBAR (DESKTOP) */}
        <button
          type="button"
          className="sidebar-toggle-btn"
          onClick={() => setIsCollapsed((prev) => !prev)}
          aria-label={isCollapsed ? "Buka sidebar" : "Tutup sidebar"}
          title={isCollapsed ? "Buka sidebar" : "Tutup sidebar"}
        >
          <ChevronLeft size={14} strokeWidth={2.5} />
        </button>

        {/* TOMBOL TUTUP DRAWER (MOBILE) */}
        <button
          type="button"
          className="sidebar-mobile-close"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
        >
          <X size={16} />
        </button>

        {/* BRAND */}
        <div className="sidebar-header">
          <div className="brand-logo">
            <img src={logoQaos} alt="Logo PT QA'OS Kreasi Indonesia" />
          </div>

          <div className="brand-info">
            <h2>
              smartorder<span className="brand-oms">.oms</span>
            </h2>
            <span>ADMIN WORKSPACE</span>
          </div>
        </div>

        {/* MAIN MENU */}
        <div className="sidebar-section">
          <p className="sidebar-label">MENU UTAMA</p>

          <nav className="sidebar-menu">
            {mainMenus.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.label;

              return (
                <button
                  type="button"
                  key={item.label}
                  className={`sidebar-item ${isActive ? "active" : ""}`}
                  onClick={() => onMenuChange(item.label)}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon size={17} strokeWidth={1.8} className="sidebar-icon" />

                  <span className="sidebar-item-label">{item.label}</span>

                  {item.count && (
                    <span className="sidebar-count">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* PREFERENCES */}
        <div className="sidebar-section preference-section">
          <p className="sidebar-label">PREFERENSI</p>

          <button
            type="button"
            className={`sidebar-item ${
              activeMenu === "Pengaturan" ? "active" : ""
            }`}
            onClick={() => onMenuChange("Pengaturan")}
            title={isCollapsed ? "Pengaturan" : undefined}
          >
            <Settings size={17} strokeWidth={1.8} className="sidebar-icon" />
            <span className="sidebar-item-label">Pengaturan</span>
          </button>
        </div>

        {/* BOTTOM AREA */}
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <CircleHelp size={16} />
            </div>

            <strong>Butuh bantuan?</strong>

            <p>Hubungi tim pengelola sistem jika ada kendala.</p>

            <button type="button" className="help-link">
              Pusat bantuan
              <ExternalLink size={11} />
            </button>
          </div>

          <button
            type="button"
            className="sidebar-item logout"
            title={isCollapsed ? "Keluar" : undefined}
          >
            <LogOut size={17} strokeWidth={1.8} className="sidebar-icon" />
            <span className="sidebar-item-label">Keluar</span>
          </button>
        </div>
      </aside>
    </>
  );
}