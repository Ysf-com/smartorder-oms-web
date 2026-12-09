const express = require("express");
const router = express.Router();
const {
  createOrder,
  getAllOrders,
  getDeadlineNotifications,
  getOrderCatalog,
  getOrderById,
  predictOrderDuration,
  updateOrderStatus,
  updateOrderDetails,
} = require("../controllers/orderController");

router.post("/", createOrder);
router.get("/", getAllOrders);
router.get("/notifications", getDeadlineNotifications);
router.get("/catalog", getOrderCatalog);
router.post("/:id/prediction", predictOrderDuration);
router.get("/:id", getOrderById);
router.patch("/:id/status", updateOrderStatus);
router.put("/:id", updateOrderDetails);

module.exports = router;
