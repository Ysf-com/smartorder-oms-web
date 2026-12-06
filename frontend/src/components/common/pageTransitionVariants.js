export const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12, // Jeda 0.12 detik antar blok elemen
    },
  },
};

export const item = {
  hidden: { opacity: 0, y: 14 }, // Muncul dari bawah sedikit ke atas
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: "easeOut",
    },
  },
};