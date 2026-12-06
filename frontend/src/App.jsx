import { useState } from "react";
import MainLayout from "./components/layout/MainLayout";
import OrderListPage from "./features/orders/pages/OrderListPage";
import OrderDetailPage from "./features/orders/pages/OrderDetailPage";
import "./App.css";

function App() {
  const [activeMenu, setActiveMenu] = useState("Pesanan");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const handleMenuChange = (menu) => {
    setActiveMenu(menu);
    // Reset detail pesanan saat berpindah menu di sidebar
    setSelectedOrder(null);
  };

  return (
    <MainLayout
      activeMenu={activeMenu}
      onMenuChange={handleMenuChange}
    >
      {selectedOrder ? (
        <OrderDetailPage
          order={selectedOrder}
          onBack={() => setSelectedOrder(null)}
          onUpdateOrder={(updatedOrder) => setSelectedOrder(updatedOrder)}
        />
      ) : (
        <OrderListPage
          onSelectOrder={(order) => setSelectedOrder(order)}
          onCreateOrder={() => alert("")}
        />
      )}
    </MainLayout>
  );
}

export default App;