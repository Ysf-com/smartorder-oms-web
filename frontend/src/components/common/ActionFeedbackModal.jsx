import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export default function ActionFeedbackModal({
  isOpen,
  onClose,
  variant = "success",
  title,
  message,
  badgeText,
  duration,
}) {
  const isSuccess = variant === "success";
  // Sukses otomatis hilang 5.5 detik, Gagal bertahan 10 detik agar sempat terbaca jelas
  const activeDuration = duration ?? (isSuccess ? 5500 : 10000);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      onClose?.();
    }, activeDuration);

    return () => clearTimeout(timer);
  }, [isOpen, activeDuration, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          style={{
            position: "fixed",
            top: "24px",
            right: "24px",
            zIndex: 9999,
            width: "min(420px, calc(100vw - 32px))",
            background: isSuccess ? "rgba(255, 255, 255, 0.97)" : "#FEF2F2",
            backdropFilter: "blur(12px)",
            borderRadius: "16px",
            padding: "16px 18px",
            boxShadow: isSuccess
              ? "0 18px 40px -10px rgba(15, 23, 42, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06)"
              : "0 20px 44px -10px rgba(220, 38, 38, 0.25), 0 4px 14px rgba(220, 38, 38, 0.12)",
            border: `1.5px solid ${isSuccess ? "#BBF7D0" : "#FCA5A5"}`,
            overflow: "hidden",
            pointerEvents: isSuccess ? "none" : "auto",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "11px",
                background: isSuccess ? "#ECFDF5" : "#FEE2E2",
                color: isSuccess ? "#10B981" : "#DC2626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {isSuccess ? <CheckCircle2 size={21} /> : <AlertCircle size={21} />}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  marginBottom: "4px",
                }}
              >
                <strong
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    color: isSuccess ? "#0F172A" : "#991B1B",
                    lineHeight: 1.3,
                  }}
                >
                  {title}
                </strong>

                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  {badgeText && (
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: isSuccess ? "#DCFCE7" : "#FEE2E2",
                        color: isSuccess ? "#15803D" : "#B91C1C",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {badgeText}
                    </span>
                  )}

                  {/* Ikon X kecil khusus saat error agar user bisa tutup setelah membaca penyebab gagal */}
                  {!isSuccess && (
                    <button
                      type="button"
                      onClick={() => onClose?.()}
                      aria-label="Tutup notifikasi"
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#B91C1C",
                        cursor: "pointer",
                        padding: "2px",
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              {message && (
                <p
                  style={{
                    margin: 0,
                    fontSize: "12.5px",
                    color: isSuccess ? "#475569" : "#7F1D1D",
                    lineHeight: 1.45,
                  }}
                >
                  {message}
                </p>
              )}
            </div>
          </div>

          {/* Progress bar penyusut waktu otomatis */}
          <motion.div
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: activeDuration / 1000, ease: "linear" }}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: "3px",
              transformOrigin: "left",
              background: isSuccess
                ? "linear-gradient(90deg, #10B981, #34D399)"
                : "linear-gradient(90deg, #DC2626, #F87171)",
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}