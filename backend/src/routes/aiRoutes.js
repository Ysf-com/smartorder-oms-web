const express = require("express");
const { extractOrderText } = require("../controllers/aiController");

const router = express.Router();

router.post("/extract-orders", extractOrderText);

module.exports = router;
