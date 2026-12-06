import { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/useAuth";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import MainLayout from "./components/layout/MainLayout";
import OrderListPage from "./features/orders/pages/OrderListPage";
import OrderDetailPage from "./features/orders/pages/OrderDetailPage";
import "./App.css";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="auth-page">
        <section
          className="auth-card"
          style={{ textAlign: "center", fontSize: "13px", color: "#6b7280" }}
        >
          Memuat sesi...
        </section>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function PublicAuthRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function OrdersWorkspace() {
  const [activeMenu, setActiveMenu] = useState("Pesanan");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const handleMenuChange = (menu) => {
    setActiveMenu(menu);
    setSelectedOrder(null);
  };

  return (
    <MainLayout activeMenu={activeMenu} onMenuChange={handleMenuChange}>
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

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicAuthRoute>
            <LoginPage />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicAuthRoute>
            <ForgotPasswordPage />
          </PublicAuthRoute>
        }
      />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <OrdersWorkspace />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}