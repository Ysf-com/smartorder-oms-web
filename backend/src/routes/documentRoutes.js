const express = require("express");
const router = express.Router();
const {
  getAllDocuments,
  createDocument,
  downloadDocumentPdf,
  deleteDocument,
} = require("../controllers/documentController");

router.get("/", getAllDocuments);
router.post("/", createDocument);
router.get("/:id/download", downloadDocumentPdf);
router.delete("/:id", deleteDocument);

module.exports = router;