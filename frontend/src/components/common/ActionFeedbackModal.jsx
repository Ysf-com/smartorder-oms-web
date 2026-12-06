import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import "../../styles/css/feedback-modal.css";

export default function ActionFeedbackModal({
  isOpen,
  onClose,
  variant = "success", // "success" | "danger" | "warning"
  title = "Berhasil Disimpan!",
  message = "Perubahan data telah berhasil diperbarui ke dalam sistem.",
  badgeText = "",
  confirmText = "Oke",
  cancelText = "Batal",
  onConfirm,
  autoCloseMs = 0,
}) {
  useEffect(() => {
    if (!isOpen || !autoCloseMs) return;
    const timer = setTimeout(() => {
      onClose?.();
    }, autoCloseMs);
    return () => clearTimeout(timer);
  }, [isOpen, autoCloseMs, onClose]);

  const isConfirmMode = typeof onConfirm === "function";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fb-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            className="fb-modal-card"
            initial={{ opacity: 0, scale: 0.9, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="fb-modal-close"
              onClick={onClose}
              aria-label="Tutup"
            >
              <X size={15} />
            </button>

            {/* IKON LINGKARAN BORDER TIPIS ALA SWEETALERT */}
            <div className={`fb-outline-icon ${variant}`}>
              {variant === "success" && (
                <svg viewBox="0 0 80 80" width="76" height="76" fill="none">
                  {/* Lingkaran border luar tipis */}
                  <circle
                    cx="40"
                    cy="40"
                    r="35"
                    stroke="#dcfce7"
                    strokeWidth="3.5"
                  />
                  {/* Animasi garis border hijau menggambar memutar */}
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="35"
                    stroke="#22c55e"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    transform="rotate(-90 40 40)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  />
                  {/* Animasi centang hijau di tengah */}
                  <motion.path
                    d="M25 41.5L35 51.5L55.5 30.5"
                    stroke="#22c55e"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{
                      pathLength: { duration: 0.32, delay: 0.28, ease: "easeOut" },
                      opacity: { duration: 0.1, delay: 0.28 },
                    }}
                  />
                </svg>
              )}

              {variant === "danger" && (
                <svg viewBox="0 0 80 80" width="76" height="76" fill="none">
                  <circle
                    cx="40"
                    cy="40"
                    r="35"
                    stroke="#fee2e2"
                    strokeWidth="3.5"
                  />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="35"
                    stroke="#ef4444"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    transform="rotate(-90 40 40)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  />
                  <motion.path
                    d="M29 29L51 51M51 29L29 51"
                    stroke="#ef4444"
                    strokeWidth="4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{
                      pathLength: { duration: 0.3, delay: 0.28, ease: "easeOut" },
                      opacity: { duration: 0.1, delay: 0.28 },
                    }}
                  />
                </svg>
              )}

              {variant === "warning" && (
                <svg viewBox="0 0 80 80" width="76" height="76" fill="none">
                  <circle
                    cx="40"
                    cy="40"
                    r="35"
                    stroke="#fef3c7"
                    strokeWidth="3.5"
                  />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="35"
                    stroke="#f59e0b"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    transform="rotate(-90 40 40)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  />
                  <motion.path
                    d="M40 25V44"
                    stroke="#f59e0b"
                    strokeWidth="4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, delay: 0.28 }}
                  />
                  <motion.circle
                    cx="40"
                    cy="53"
                    r="2.5"
                    fill="#f59e0b"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.45 }}
                  />
                </svg>
              )}
            </div>

            {badgeText && <span className={`fb-badge ${variant}`}>{badgeText}</span>}

            <h3 className="fb-title">{title}</h3>
            <p className="fb-message">{message}</p>

            <div className="fb-actions">
              {isConfirmMode && (
                <button
                  type="button"
                  className="fb-btn-cancel"
                  onClick={onClose}
                >
                  {cancelText}
                </button>
              )}

              <button
                type="button"
                className={`fb-btn-primary ${variant}`}
                onClick={() => {
                  if (isConfirmMode) {
                    onConfirm();
                  } else {
                    onClose?.();
                  }
                }}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}