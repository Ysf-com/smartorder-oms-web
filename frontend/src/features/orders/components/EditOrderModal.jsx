import { useState, useMemo, useEffect } from "react";
import {
  X,
  Pencil,
  Package,
  HelpCircle,
  Check,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { orderApi } from "../../../services/orderService";
import "../../../styles/css/edit-order-modal.css";

const formatCurrency = (val) =>
  new Intl.NumberFormat("id-ID").format(Math.max(0, Math.round(val || 0)));

const norm = (val) => String(val || "").trim().toLowerCase();

function extractQuantitiesFromOrder(order) {
  const result = {};
  if (Array.isArray(order?.items) && order.items.length > 0) {
    for (const item of order.items) {
      const code = String(item.size_code || "").trim();
      const qty = Number(item.quantity ?? item.total_qty) || 0;
      if (code && qty > 0) {
        result[code] = String((Number(result[code]) || 0) + qty);
      }
    }
  }
  if (Object.keys(result).length === 0 && typeof order?.sizes === "string") {
    for (const part of order.sizes.split(",")) {
      const match = part.trim().match(/^([A-Za-z0-9\s]+?)\s*\((\d+)\)$/);
      if (match && Number(match[2]) > 0) {
        result[match[1].trim()] = String(Number(match[2]));
      }
    }
  }
  return result;
}

export default function EditOrderModal(props) {
  const { isOpen, order } = props;

  return (
    <EditOrderModalForm
      key={`${isOpen}:${order?.id || ""}:${order?.items?.length || 0}`}
      {...props}
    />
  );
}

function EditOrderModalForm({
  isOpen,
  onClose,
  order,
  onSaveOrder,
}) {
  const primaryItem = Array.isArray(order?.items) ? order.items[0] || {} : {};

  const [customer, setCustomer] = useState(order?.customer || "");
  const [contact, setContact] = useState(order?.contact || "");
  const [phone, setPhone] = useState(order?.phone || "");
  const [address, setAddress] = useState(order?.address || "");

  const [productId, setProductId] = useState(
    primaryItem.product_id ? String(primaryItem.product_id) : ""
  );
  const [materialId, setMaterialId] = useState(
    primaryItem.material_id ? String(primaryItem.material_id) : ""
  );
  const [colorId, setColorId] = useState(
    primaryItem.color_id ? String(primaryItem.color_id) : ""
  );
  const [sleeveTypeId, setSleeveTypeId] = useState(
    primaryItem.sleeve_type_id
      ? String(primaryItem.sleeve_type_id)
      : norm(order?.sleeveType || primaryItem.sleeve_type) === "none"
      ? "none"
      : ""
  );
  const [method, setMethod] = useState(
    order?.method || primaryItem.custom_method || ""
  );
  const [printConfigId, setPrintConfigId] = useState(
    primaryItem.print_config_id ? String(primaryItem.print_config_id) : ""
  );
  const [printPosition, setPrintPosition] = useState(
    order?.printPosition || primaryItem.print_code || "A1"
  );
  const [customPositionDetail, setCustomPositionDetail] = useState(
    (order?.printPosition === "A.custom" || primaryItem.print_code === "A.custom") &&
      order?.customPosition &&
      order?.customPosition !== "posisi kustom lainnya"
      ? order.customPosition
      : ""
  );
  const [quantities, setQuantities] = useState(() =>
    extractQuantitiesFromOrder(order)
  );

  const [deadline, setDeadline] = useState(order?.deadline || "");
  const [notes, setNotes] = useState(order?.notes || "");

  const [discountInput, setDiscountInput] = useState(() => {
    const initial = Number(order?.discount) || 0;
    return initial > 0 ? String(initial) : "";
  });
  const [discountNote, setDiscountNote] = useState(order?.discountNote || "");
  const [showPositionGuide, setShowPositionGuide] = useState(false);
  const [formError, setFormError] = useState("");
  const [catalog, setCatalog] = useState(null);

  // Ambil Master Data Katalog & pastikan semua dropdown langsung terisi data lama
  useEffect(() => {
    if (!isOpen || !order) return;
    let isMounted = true;

    orderApi
      .getCatalog()
      .then((data) => {
        if (!isMounted || !data) return;
        setCatalog(data);

        const item0 = Array.isArray(order.items) ? order.items[0] || {} : {};

        // 1. Jenis Produk
        let resolvedProdId = item0.product_id ? String(item0.product_id) : "";
        if (!resolvedProdId && Array.isArray(data.products)) {
          const pNameLower = norm(order.productName);
          const pCodeLower = norm(item0.product_code);
          const sortedProds = [...data.products].sort(
            (a, b) => b.name.length - a.name.length
          );
          const matchedProd =
            sortedProds.find((p) => norm(p.code) === pCodeLower) ||
            sortedProds.find((p) => pNameLower.includes(norm(p.name)));
          if (matchedProd) resolvedProdId = String(matchedProd.id);
        }
        if (resolvedProdId) setProductId(resolvedProdId);

        // 2. Bahan / Material
        let resolvedMatId = item0.material_id ? String(item0.material_id) : "";
        if (!resolvedMatId && resolvedProdId && Array.isArray(data.materials)) {
          const matText = norm(item0.material || order.material || order.productName);
          const prodMats = data.materials.filter(
            (m) => String(m.product_id) === resolvedProdId
          );
          const matchedMat =
            prodMats.find((m) => norm(m.name) === norm(item0.material || order.material)) ||
            prodMats.find((m) => matText.includes(norm(m.name))) ||
            (prodMats.length === 1 ? prodMats[0] : null);
          if (matchedMat) resolvedMatId = String(matchedMat.id);
        }
        if (resolvedMatId) setMaterialId(resolvedMatId);

        // 3. Warna Katalog
        let resolvedColId = item0.color_id ? String(item0.color_id) : "";
        if (!resolvedColId && order.color && Array.isArray(data.colors)) {
          const rawColor = norm(order.color);
          const matchedCol =
            data.colors.find((c) => norm(c.name) === rawColor) ||
            data.colors.find((c) => rawColor.includes(norm(c.name)));
          if (matchedCol) resolvedColId = String(matchedCol.id);
        }
        if (resolvedColId) setColorId(resolvedColId);

        // 4. Tipe Lengan
        let resolvedSleeveId = item0.sleeve_type_id
          ? String(item0.sleeve_type_id)
          : "";
        const rawSleeve = norm(order.sleeveType || item0.sleeve_type);
        if (!resolvedSleeveId && rawSleeve && Array.isArray(data.sleeveCatalog)) {
          if (rawSleeve === "none" || rawSleeve === "-") {
            const noneSlv = data.sleeveCatalog.find((s) => norm(s.name) === "none");
            resolvedSleeveId = noneSlv ? String(noneSlv.id) : "none";
          } else {
            const matchedSlv = data.sleeveCatalog.find(
              (s) => norm(s.name) === rawSleeve
            );
            if (matchedSlv) resolvedSleeveId = String(matchedSlv.id);
          }
        }
        if (resolvedSleeveId) setSleeveTypeId(resolvedSleeveId);

        // 5. Metode & Posisi Print Config
        const rawPos = norm(order.printPosition || item0.print_code);
        const prodCode = data.products?.find(
          (p) => String(p.id) === resolvedProdId
        )?.code;
        if (Array.isArray(data.printConfigs)) {
          const matchedCfg =
            data.printConfigs.find(
              (cfg) => String(cfg.id) === String(item0.print_config_id)
            ) ||
            data.printConfigs.find(
              (cfg) =>
                (!prodCode || cfg.product_code === prodCode) &&
                norm(cfg.code) === rawPos
            );

          if (matchedCfg) {
            setPrintConfigId(String(matchedCfg.id));
            setPrintPosition(matchedCfg.code);
            if (matchedCfg.custom_method) {
              setMethod((prev) => prev || matchedCfg.custom_method);
            }
          }
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [isOpen, order]);

  const selectedProduct = useMemo(
    () => catalog?.products?.find((row) => String(row.id) === String(productId)),
    [catalog, productId]
  );

  const availableMaterials = useMemo(
    () =>
      (catalog?.materials || []).filter(
        (row) => String(row.product_id) === String(productId)
      ),
    [catalog, productId]
  );

  const selectedMaterial = useMemo(
    () => availableMaterials.find((row) => String(row.id) === String(materialId)),
    [availableMaterials, materialId]
  );

  const availableColors = useMemo(() => {
    const ids = new Set(
      (catalog?.productColors || [])
        .filter((row) => String(row.product_id) === String(productId))
        .map((row) => row.color_id)
    );
    const filtered = (catalog?.colors || []).filter((row) => ids.has(row.id));
    // Jika colorId lama ada di master colors tapi tidak di productColors, tetap tampilkan agar tidak kosong
    if (
      colorId &&
      !filtered.some((c) => String(c.id) === String(colorId)) &&
      catalog?.colors
    ) {
      const extra = catalog.colors.find((c) => String(c.id) === String(colorId));
      if (extra) return [extra, ...filtered];
    }
    return filtered;
  }, [catalog, productId, colorId]);

  const selectedColor = useMemo(
    () => availableColors.find((row) => String(row.id) === String(colorId)),
    [availableColors, colorId]
  );

  const availableSleeves = useMemo(() => {
    const productCode = selectedProduct?.code;
    const clothing = ["KAOS", "POLO", "JERSEY"].includes(productCode);
    const activeSleeveIds = new Set(
      (catalog?.availableSizes || [])
        .filter(
          (row) =>
            String(row.product_id) === String(productId) &&
            String(row.material_id) === String(materialId)
        )
        .map((row) => String(row.sleeve_type_id || "none"))
    );

    return (catalog?.sleeveCatalog || [])
      .filter((row) => {
        if (!clothing) return ["None", "lainnya"].includes(row.name);
        if (["POLO", "JERSEY"].includes(productCode) && row.name.includes("Anak")) {
          return false;
        }
        return !["None", "NA"].includes(row.name);
      })
      .map((row) => {
        const idVal = row.name === "None"
          ? (activeSleeveIds.has(String(row.id)) ? String(row.id) : "none")
          : String(row.id);
        return {
          id: idVal,
          name: row.name,
          unavailable: activeSleeveIds.size > 0 && !activeSleeveIds.has(idVal),
        };
      });
  }, [catalog, selectedProduct, productId, materialId]);

  const selectedSleeve = useMemo(
    () => availableSleeves.find((row) => String(row.id) === String(sleeveTypeId)),
    [availableSleeves, sleeveTypeId]
  );

  const availableMethods = useMemo(() => {
    const productCode = selectedProduct?.code;
    if (!productCode || !catalog?.printConfigs) return [];
    const list = [
      ...new Set(
        catalog.printConfigs
          .filter((row) => row.product_code === productCode)
          .map((row) => row.custom_method)
      ),
    ];
    if (method && !list.includes(method)) {
      list.unshift(method);
    }
    return list;
  }, [catalog, selectedProduct, method]);

  const availablePrintConfigs = useMemo(() => {
    const productCode = selectedProduct?.code;
    if (!productCode || !catalog?.printConfigs) return [];
    return catalog.printConfigs.filter(
      (row) =>
        row.product_code === productCode &&
        (!method || row.custom_method === method)
    );
  }, [catalog, selectedProduct, method]);

  const availableSizes = useMemo(() => {
    const unique = new Map();

    if (productId && materialId && catalog?.availableSizes) {
      for (const row of catalog.availableSizes) {
        const matchesProdMat =
          String(row.product_id) === String(productId) &&
          String(row.material_id) === String(materialId);
        const matchesSleeve =
          !sleeveTypeId ||
          String(row.sleeve_type_id || "none") === String(sleeveTypeId);

        if (matchesProdMat && matchesSleeve) {
          unique.set(row.size_code, row);
        }
      }
    }

    for (const existingCode of Object.keys(quantities)) {
      if (!unique.has(existingCode)) {
        const fallbackSize = (catalog?.sizes || []).find(
          (s) => s.code === existingCode
        );
        unique.set(existingCode, {
          size_id: fallbackSize?.id || existingCode,
          size_code: existingCode,
          sort_order: fallbackSize?.sort_order ?? 999,
        });
      }
    }

    return [...unique.values()].sort(
      (a, b) =>
        (a.sort_order ?? 999) - (b.sort_order ?? 999) ||
        a.size_code.localeCompare(b.size_code)
    );
  }, [catalog, productId, materialId, sleeveTypeId, quantities]);

  const handleProductChange = (nextProductId) => {
    setProductId(nextProductId);
    const mats = (catalog?.materials || []).filter(
      (row) => String(row.product_id) === String(nextProductId)
    );
    setMaterialId(mats.length === 1 ? String(mats[0].id) : "");
    setColorId("");
    setSleeveTypeId("");
    setMethod("");
    setPrintConfigId("");
    setPrintPosition("");
  };

  const handleMaterialChange = (nextMaterialId) => {
    setMaterialId(nextMaterialId);
    if (catalog?.availableSizes && productId && nextMaterialId && sleeveTypeId) {
      const validSleeves = new Set(
        catalog.availableSizes
          .filter(
            (row) =>
              String(row.product_id) === String(productId) &&
              String(row.material_id) === String(nextMaterialId)
          )
          .map((row) => String(row.sleeve_type_id || "none"))
      );
      if (validSleeves.size > 0 && !validSleeves.has(String(sleeveTypeId))) {
        setSleeveTypeId("");
      }
    }
  };

  const handlePrintConfigChange = (nextConfigId) => {
    setPrintConfigId(nextConfigId);
    const cfg = (catalog?.printConfigs || []).find(
      (row) => String(row.id) === String(nextConfigId)
    );
    setPrintPosition(cfg?.code || "");
  };

  const pricing = useMemo(() => {
    const totalQty = Object.values(quantities).reduce(
      (sum, q) => sum + (Number(q) || 0),
      0
    );

    const minGrosir = Number(selectedProduct?.min_grosir_qty || Infinity);
    const tier = totalQty >= minGrosir ? "GROSIR" : "SATUAN";

    let calculatedSubtotal = 0;
    let hasRulePrice = false;

    if (catalog?.priceRules && productId && materialId && totalQty > 0) {
      for (const [szCode, rawQty] of Object.entries(quantities)) {
        const q = Number(rawQty) || 0;
        if (q <= 0) continue;

        const sizeRow = availableSizes.find((s) => s.size_code === szCode);
        const rule = catalog.priceRules.find(
          (r) =>
            String(r.product_id) === String(productId) &&
            String(r.material_id) === String(materialId) &&
            String(r.sleeve_type_id || "none") === String(sleeveTypeId || "none") &&
            String(r.size_id) === String(sizeRow?.size_id) &&
            String(r.print_config_id ?? "") === String(printConfigId ?? "") &&
            r.price_tier === tier
        );

        if (rule) {
          hasRulePrice = true;
          calculatedSubtotal += Number(rule.selling_price) * q;
        }
      }
    }

    const baseSubtotal =
      hasRulePrice && calculatedSubtotal > 0
        ? calculatedSubtotal
        : Number(order?.subtotal) ||
          (Number(order?.total) || 0) + (Number(order?.discount) || 0);

    const numericDiscount = Number(discountInput) || 0;
    const validDiscount = Math.min(Math.max(0, numericDiscount), baseSubtotal);
    const newTotal = Math.max(0, baseSubtotal - validDiscount);
    const dpPaid =
      order?.dpPaid != null
        ? Number(order.dpPaid)
        : Math.round((Number(order?.total) || newTotal) * 0.5);
    const remaining = Math.max(0, newTotal - dpPaid);

    return {
      qty: totalQty,
      tier,
      subtotal: baseSubtotal,
      discount: validDiscount,
      newTotal,
      dpPaid,
      remaining,
    };
  }, [
    quantities,
    selectedProduct,
    catalog,
    productId,
    materialId,
    sleeveTypeId,
    printConfigId,
    availableSizes,
    order,
    discountInput,
  ]);

  const handleDiscountChange = (e) => {
    const rawDigits = e.target.value.replace(/\D/g, "");
    const cleaned = rawDigits.replace(/^0+(?=\d)/, "");
    setDiscountInput(cleaned);
  };

  const applyQuickDiscount = (type, value) => {
    if (type === "nominal") {
      setDiscountInput(String(value));
    } else if (type === "percent") {
      setDiscountInput(String(Math.round((pricing.subtotal * value) / 100)));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");

    if (!productId || !materialId) {
      setFormError("Jenis produk dan bahan/varian wajib dipilih.");
      return;
    }

    if (pricing.qty < 1) {
      setFormError("Isi kuantitas minimal 1 pcs pada salah satu ukuran.");
      return;
    }

    const formattedSizes = Object.entries(quantities)
      .filter(([, q]) => Number(q) > 0)
      .map(([sz, q]) => `${sz} (${Number(q)})`)
      .join(", ");

    const selectedCfg = availablePrintConfigs.find(
      (cfg) => String(cfg.id) === String(printConfigId)
    );
    const resolvedPrintCode = selectedCfg?.code || printPosition || "A1";
    const isCustomPos = resolvedPrintCode === "A.custom";

    const displayProductName = selectedProduct
      ? `${selectedProduct.name}${selectedMaterial ? ` ${selectedMaterial.name}` : ""}`
      : order?.productName || "-";
    const displayMaterialName = selectedMaterial?.name || order?.material || "-";
    const displayColorName = selectedColor?.name || order?.color || "Standar";
    const displaySleeveName =
      selectedSleeve?.name ||
      (sleeveTypeId === "none" ? "None" : order?.sleeveType || "Short Sleeve");

    const updatedOrder = {
      ...order,
      customer: customer.trim(),
      contact: contact.trim(),
      phone: phone.trim(),
      address: address.trim(),
      product_id: Number(productId),
      material_id: Number(materialId),
      color_id: colorId ? Number(colorId) : null,
      sleeve_type_id: sleeveTypeId || "none",
      print_config_id: printConfigId ? Number(printConfigId) : null,
      quantities,
      productName: displayProductName,
      material: displayMaterialName,
      color: displayColorName,
      sleeve: displaySleeveName,
      sleeveType: displaySleeveName,
      method: method.trim(),
      sizes: formattedSizes,
      quantity: pricing.qty,
      printPosition: resolvedPrintCode,
      customPosition: isCustomPos
        ? customPositionDetail.trim() || "posisi kustom lainnya"
        : selectedCfg?.print_details || resolvedPrintCode,
      deadline: deadline.trim(),
      notes: notes.trim(),
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      discountNote: discountNote.trim(),
      total: pricing.newTotal,
      dpPaid: pricing.dpPaid,
    };

    onSaveOrder?.(updatedOrder);
  };

  const bannerTitle = selectedProduct
    ? `${selectedProduct.name}${selectedMaterial ? ` ${selectedMaterial.name}` : ""}`
    : order?.productName || "Produk Pesanan";
  const bannerColor = selectedColor?.name || order?.color || "-";
  const bannerSleeve =
    selectedSleeve?.name ||
    (sleeveTypeId === "none" ? "None" : order?.sleeveType || "-");

  return (
    <AnimatePresence>
      {isOpen && order && (
        <motion.div
          className="edit-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="edit-modal-container"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER */}
            <div className="edit-modal-header">
              <div className="edit-modal-title-group">
                <div className="edit-modal-icon">
                  <Pencil size={16} />
                </div>
                <div>
                  <h2>Edit Detail Pesanan</h2>
                  <p>
                    Perbarui informasi pelanggan, rincian produk, kuantitas per
                    ukuran, dan penyesuaian diskon pesanan{" "}
                    <span>{order.id}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="edit-modal-close"
                onClick={onClose}
                aria-label="Tutup modal"
              >
                <X size={16} />
              </button>
            </div>

            {/* BODY FORM */}
            <form onSubmit={handleSubmit} className="edit-modal-body">
              {/* 1. INFORMASI PELANGGAN */}
              <div className="edit-section">
                <div className="edit-section-title">
                  <span className="edit-step-badge">1</span>
                  <span>INFORMASI PELANGGAN</span>
                </div>

                <div className="edit-grid-2">
                  <div className="edit-field">
                    <label>Perusahaan / Instansi</label>
                    <input
                      type="text"
                      value={customer}
                      onChange={(e) => setCustomer(e.target.value)}
                      required
                    />
                  </div>

                  <div className="edit-field">
                    <label>Nama Kontak Pemesan</label>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <label>Nomor WhatsApp</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <label>Alamat Pengiriman</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* 2. RINCIAN ITEM & SPESIFIKASI PESANAN */}
              <div className="edit-section">
                <div className="edit-section-title">
                  <span className="edit-step-badge">2</span>
                  <span>RINCIAN ITEM &amp; SPESIFIKASI PESANAN</span>
                </div>

                {/* KARTU RINGKASAN PRODUK */}
                <div className="edit-product-banner">
                  <div className="edit-product-left">
                    <div className="edit-product-icon">
                      <Package size={18} />
                    </div>
                    <div>
                      <strong>{bannerTitle}</strong>
                      <p>
                        {method || "Sablon DTF"} • {bannerColor} •{" "}
                        {bannerSleeve}
                      </p>
                      <span>
                        Harga {pricing.tier.toLowerCase()} • {pricing.qty} pcs
                      </span>
                    </div>
                  </div>
                  <span className="edit-qty-pill">{pricing.qty} pcs</span>
                </div>

                {/* BARIS 1: Jenis Produk | Bahan / Varian */}
                <div className="edit-grid-2" style={{ marginTop: "14px" }}>
                  <div className="edit-field">
                    <label>Jenis Produk *</label>
                    <select
                      value={productId}
                      onChange={(e) => handleProductChange(e.target.value)}
                      required
                    >
                      <option value="">Pilih jenis produk</option>
                      {(catalog?.products || []).map((row) => (
                        <option key={row.id} value={row.id}>
                          {row.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="edit-field">
                    <label>Bahan / Varian Material *</label>
                    <select
                      value={materialId}
                      onChange={(e) => handleMaterialChange(e.target.value)}
                      disabled={!productId}
                      required
                    >
                      <option value="">Pilih bahan / varian</option>
                      {availableMaterials.map((row) => (
                        <option key={row.id} value={row.id}>
                          {row.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* BARIS 2: Warna Katalog | Tipe Lengan | Metode Cetak */}
                <div className="edit-grid-3" style={{ marginTop: "12px" }}>
                  <div className="edit-field">
                    <label>Warna Katalog</label>
                    <select
                      value={colorId}
                      onChange={(e) => setColorId(e.target.value)}
                      disabled={!productId}
                    >
                      <option value="">
                        {availableColors.length
                          ? "Pilih warna"
                          : "Tidak tersedia"}
                      </option>
                      {availableColors.map((row) => (
                        <option key={row.id} value={row.id}>
                          {row.catalog_number
                            ? `${String(row.catalog_number).padStart(2, "0")} · `
                            : ""}
                          {row.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="edit-field">
                    <label>Tipe Lengan / Potongan</label>
                    <select
                      value={sleeveTypeId}
                      onChange={(e) => setSleeveTypeId(e.target.value)}
                      disabled={!materialId}
                    >
                      <option value="">Pilih tipe lengan</option>
                      {availableSleeves.map((row) => (
                        <option
                          key={row.id}
                          value={row.id}
                          disabled={row.unavailable}
                        >
                          {row.unavailable
                            ? `${row.name} (ukuran tidak tersedia)`
                            : row.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="edit-field">
                    <label>Metode Cetak / Bordir</label>
                    <select
                      value={method}
                      onChange={(e) => {
                        setMethod(e.target.value);
                        setPrintConfigId("");
                        setPrintPosition("");
                      }}
                      disabled={!productId}
                    >
                      <option value="">Pilih metode</option>
                      {availableMethods.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* BARIS 3: Posisi Cetak / Bordir */}
                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <div className="edit-label-row">
                    <label>Posisi Sablon / Print Config (Katalog QA&apos;OS)</label>
                    <button
                      type="button"
                      className="edit-guide-btn"
                      onClick={() => setShowPositionGuide((prev) => !prev)}
                    >
                      <HelpCircle size={12} />
                      <span>Panduan Kode Posisi</span>
                    </button>
                  </div>

                  <div className="edit-sablon-select-box">
                    <span className="edit-sablon-code">
                      {printPosition || "-"}
                    </span>
                    <select
                      value={printConfigId}
                      onChange={(e) => handlePrintConfigChange(e.target.value)}
                      disabled={!productId || !method}
                    >
                      <option value="">Pilih kode dan detail posisi</option>
                      {availablePrintConfigs.map((row) => (
                        <option key={row.id} value={row.id}>
                          {row.code} · {row.print_details}
                        </option>
                      ))}
                    </select>
                  </div>

                  {printPosition === "A.custom" && (
                    <div style={{ marginTop: "8px" }}>
                      <input
                        type="text"
                        value={customPositionDetail}
                        onChange={(e) =>
                          setCustomPositionDetail(e.target.value)
                        }
                        placeholder="Tulis detail titik cetak kustom (misal: Lengan kiri 8x8 cm + Tengkuk)"
                        required
                      />
                    </div>
                  )}

                  {showPositionGuide && (
                    <div className="edit-guide-popover">
                      <strong>Panduan Master Print Config QA&apos;OS:</strong>
                      <p>
                        A1–A3: Dada Kiri/Kanan (+ Punggung A4/A3) • A4–A6: Dada
                        Tengah (28x10, A4, A3) • A7–A9: Dada Tengah + Punggung
                        (A4/A3) • 1T–3T: Khusus Topi • 1S–2S: Khusus Tote Bag •
                        A.custom: Posisi kustom lainnya.
                      </p>
                    </div>
                  )}
                </div>

                {/* BARIS 4: KUANTITAS PER UKURAN */}
                <div className="edit-size-area" style={{ marginTop: "14px" }}>
                  <div className="edit-size-header">
                    <div>
                      <strong>Kuantitas per ukuran *</strong>
                      <small>
                        Harga satuan otomatis menyesuaikan harga katalog (
                        {pricing.tier === "GROSIR"
                          ? "Harga Grosir"
                          : "Harga Satuan"}
                        ).
                      </small>
                    </div>
                    <span className="edit-size-total-badge">
                      Total: {pricing.qty} pcs
                    </span>
                  </div>

                  {availableSizes.length > 0 ? (
                    <div className="edit-size-grid">
                      {availableSizes.map((sz) => (
                        <label
                          key={sz.size_id}
                          className="edit-size-box"
                        >
                          <span>{sz.size_code}</span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={quantities[sz.size_code] || ""}
                            onChange={(e) =>
                              setQuantities((prev) => ({
                                ...prev,
                                [sz.size_code]: e.target.value,
                              }))
                            }
                            placeholder="0"
                          />
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="edit-empty-sizes">
                      Pilih jenis produk, bahan, dan tipe lengan untuk memuat
                      daftar ukuran katalog.
                    </div>
                  )}
                </div>

                {/* DEADLINE */}
                <div
                  className="edit-field"
                  style={{ marginTop: "12px", maxWidth: "240px" }}
                >
                  <label>Deadline</label>
                  <input
                    type="text"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    placeholder="27 Nov 2026"
                  />
                </div>

                {/* CATATAN PESANAN */}
                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <label>Catatan pesanan</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Catatan produksi / sablon..."
                  />
                </div>
              </div>

              {/* 3. PENYESUAIAN DISKON & TAGIHAN */}
              <div className="edit-section">
                <div className="edit-section-title">
                  <span className="edit-step-badge">3</span>
                  <span>PENYESUAIAN DISKON &amp; TAGIHAN</span>
                </div>

                <div className="edit-subtotal-bar">
                  <span>Subtotal Produk ({pricing.qty} pcs)</span>
                  <strong>Rp {formatCurrency(pricing.subtotal)}</strong>
                </div>

                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <div className="edit-label-row">
                    <label>Nominal Diskon (Rp)</label>
                    <div className="edit-quick-discounts">
                      <span>Opsi Cepat:</span>
                      <button
                        type="button"
                        onClick={() => applyQuickDiscount("nominal", 50000)}
                      >
                        50rb
                      </button>
                      <button
                        type="button"
                        onClick={() => applyQuickDiscount("nominal", 100000)}
                      >
                        100rb
                      </button>
                      <button
                        type="button"
                        onClick={() => applyQuickDiscount("percent", 5)}
                      >
                        5%
                      </button>
                      <button
                        type="button"
                        onClick={() => applyQuickDiscount("percent", 10)}
                      >
                        10%
                      </button>
                    </div>
                  </div>

                  <div className="edit-currency-input">
                    <span>Rp</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={discountInput}
                      onChange={handleDiscountChange}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="edit-field" style={{ marginTop: "12px" }}>
                  <label>Catatan / Alasan Diskon (Opsional)</label>
                  <input
                    type="text"
                    value={discountNote}
                    onChange={(e) => setDiscountNote(e.target.value)}
                    placeholder="Diskon negosiasi quotation / repeat order"
                  />
                </div>

                {/* BOX KALKULASI DINAMIS TAGIHAN */}
                <div className="edit-calc-box">
                  <span className="edit-calc-header">
                    KALKULASI DINAMIS TAGIHAN
                  </span>

                  <div className="edit-calc-row main">
                    <span>Total Tagihan Baru</span>
                    <strong>Rp {formatCurrency(pricing.newTotal)}</strong>
                  </div>

                  <div className="edit-calc-row sub">
                    <span>DP Diterima (Tetap)</span>
                    <span className="dp-green">
                      Rp {formatCurrency(pricing.dpPaid)}
                    </span>
                  </div>

                  <div className="edit-calc-divider" />

                  <div className="edit-calc-row balance">
                    <span>Sisa Pembayaran Pelunasan</span>
                    <strong>Rp {formatCurrency(pricing.remaining)}</strong>
                  </div>
                </div>
              </div>

              {formError && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "10px",
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#b91c1c",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                >
                  {formError}
                </div>
              )}

              {/* FOOTER BUTTONS */}
              <div className="edit-modal-footer">
                <button
                  type="button"
                  className="btn-edit-cancel"
                  onClick={onClose}
                >
                  Batal
                </button>
                <button type="submit" className="btn-edit-save">
                  <Check size={15} />
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}