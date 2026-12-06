const express = require('express');
const {
  login,
  me,
  logout,
  forgotPassword,
  resetPassword,
} = require('../controllers/auth.controller');
const { authenticateJWT, requireRoles } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticateJWT, requireRoles('ADMIN', 'OWNER'), me);
router.post('/logout', authenticateJWT, logout);

module.exports = router;
