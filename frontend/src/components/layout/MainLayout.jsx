import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function MainLayout({
  activeMenu,
  onMenuChange,
  orderCount = 0,
  onSelectOrder,
  children,
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleSelectMenu = (menu) => {
    onMenuChange(menu);
    setIsMobileOpen(false);
  };

  return (
    <div className="app-layout">
      <Sidebar
        activeMenu={activeMenu}
        onMenuChange={handleSelectMenu}
        orderCount={orderCount}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="main-section">
        <Topbar
          activeMenu={activeMenu}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
          onSelectOrder={onSelectOrder}
        />
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}