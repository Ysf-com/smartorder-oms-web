const express = require("express");
const router = express.Router();
const validate = require("../middleware/validate");
const { createDocumentSchema } = require("../validators/schemas");
const {
  getAllDocuments,
  createDocument,
  downloadDocumentPdf,
  deleteDocument,
} = require("../controllers/documentController");

router.get("/", getAllDocuments);
router.post("/", validate(createDocumentSchema), createDocument);
router.get("/:id/download", downloadDocumentPdf);
router.delete("/:id", deleteDocument);

module.exports = router;