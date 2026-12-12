const express = require("express");
const router = express.Router();
const validate = require("../middleware/validate");
const {
  productSchema,
  printConfigSchema,
  colorSchema,
} = require("../validators/schemas");
const catalogController = require("../controllers/catalogController");

router.get("/", catalogController.getCatalog);
router.post("/products", validate(productSchema), catalogController.createProduct);
router.put("/products/:id", validate(productSchema), catalogController.updateProduct);
router.post(
  "/products/:productId/print-configs",
  validate(printConfigSchema),
  catalogController.addPrintConfig
);
router.post("/colors", validate(colorSchema), catalogController.saveColor);

module.exports = router;