const express = require('express');
const router = express.Router();
const catalogController = require('../controllers/catalogController');

router.get('/', catalogController.getCatalog);
router.post('/products', catalogController.createProduct);
router.put('/products/:id', catalogController.updateProduct);
router.post('/products/:productId/print-configs', catalogController.addPrintConfig);
router.post('/colors', catalogController.saveColor);

module.exports = router;