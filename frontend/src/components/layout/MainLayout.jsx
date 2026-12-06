import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function MainLayout({ activeMenu, onMenuChange, children }) {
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
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="main-section">
        <Topbar
          activeMenu={activeMenu}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
        />
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}