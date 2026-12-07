const express = require("express");
const router = express.Router();
const {
  getAllOrders,
  getOrderCatalog,
  getOrderById,
  updateOrderStatus,
  updateOrderDetails,
} = require("../controllers/orderController");

router.get("/", getAllOrders);
router.get("/catalog", getOrderCatalog);
router.get("/:id", getOrderById);
router.patch("/:id/status", updateOrderStatus);
router.put("/:id", updateOrderDetails);

module.exports = router;