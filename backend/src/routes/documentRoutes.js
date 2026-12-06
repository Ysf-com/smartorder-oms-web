const express = require("express");
const router = express.Router();
const {
  getAllDocuments,
  createDocument,
  downloadDocumentPdf,
} = require("../controllers/documentController");

router.get("/", getAllDocuments);
router.post("/", createDocument);
router.get("/:id/download", downloadDocumentPdf);

module.exports = router;