const express = require("express");
const router = express.Router();
const {
  createOrder,
  getAllOrders,
  getOrderCatalog,
  getOrderById,
  updateOrderStatus,
  updateOrderDetails,
} = require("../controllers/orderController");

router.post("/", createOrder);
router.get("/", getAllOrders);
router.get("/catalog", getOrderCatalog);
router.get("/:id", getOrderById);
router.patch("/:id/status", updateOrderStatus);
router.put("/:id", updateOrderDetails);

module.exports = router;
