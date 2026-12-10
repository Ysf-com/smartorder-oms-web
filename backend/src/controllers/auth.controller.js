const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { getJwtSecret } = require('../middleware/auth.middleware');
const { sendPasswordResetEmail } = require('../config/mailer');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role,
    is_active: row.is_active,
    created_at: row.created_at,
    avatar_data_url: row.avatar_data_url || null,
  };
}

/**
 * POST /api/auth/login
 * Authenticates ADMIN or OWNER using email or username + password and returns a JWT.
 */
async function login(req, res, next) {
  try {
    const rawIdentifier = req.body?.identifier ?? req.body?.email ?? req.body?.username ?? '';
    const identifier = String(rawIdentifier).trim();
    const password = String(req.body?.password ?? '');

    if (!identifier || !password) {
      return res.status(400).json({
        message: 'Email/Username dan password wajib diisi.',
      });
    }

    const result = await db.query(
      `
      SELECT id, name AS username, email, role, password_hash, is_active, created_at, avatar_data_url
      FROM users
      WHERE LOWER(email) = LOWER($1) OR LOWER(name) = LOWER($1)
      ORDER BY CASE WHEN LOWER(email) = LOWER($1) THEN 0 ELSE 1 END, id ASC
      LIMIT 1
      `,
      [identifier]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Email/Username atau password salah.' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ message: 'Akun Anda sedang dinonaktifkan. Hubungi Owner/Admin.' });
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      return res.status(401).json({ message: 'Email/Username atau password salah.' });
    }

    const token = jwt.sign(
      { sub: user.id, role: user.role, type: 'access' },
      getJwtSecret(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the authenticated user profile from req.user.
 */
function me(req, res) {
  return res.json({ user: req.user });
}

/**
 * PATCH /api/auth/profile
 * Updates the authenticated user's editable profile fields.
 */
async function updateProfile(req, res, next) {
  try {
    const username = String(req.body?.username ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const avatarDataUrl = req.body?.avatar_data_url;

    if (!username || username.length > 120) {
      return res.status(400).json({ message: 'Nama lengkap wajib diisi (maksimal 120 karakter).' });
    }
    if (!email || email.length > 150 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Masukkan alamat email yang valid.' });
    }
    if (avatarDataUrl !== undefined && avatarDataUrl !== null &&
        (typeof avatarDataUrl !== 'string' || avatarDataUrl.length > 80 * 1024 ||
         !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarDataUrl))) {
      return res.status(400).json({ message: 'Foto harus berupa PNG, JPEG, atau WebP dengan ukuran yang didukung.' });
    }

    const result = avatarDataUrl === undefined
      ? await db.query(
          `UPDATE users SET name = $1, email = $2 WHERE id = $3
           RETURNING id, name AS username, email, role, is_active, created_at, avatar_data_url`,
          [username, email, req.user.id]
        )
      : await db.query(
          `UPDATE users SET name = $1, email = $2, avatar_data_url = $3 WHERE id = $4
           RETURNING id, name AS username, email, role, is_active, created_at, avatar_data_url`,
          [username, email, avatarDataUrl, req.user.id]
        );

    if (!result.rows.length) return res.status(404).json({ message: 'Akun pengguna tidak ditemukan.' });
    return res.json({ user: sanitizeUser(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Email tersebut sudah digunakan oleh akun lain.' });
    }
    return next(err);
  }
}

/**
 * POST /api/auth/logout
 * Stateless JWT logout acknowledgement.
 */
function logout(req, res) {
  return res.json({ message: 'Logout berhasil.' });
}

/**
 * POST /api/auth/forgot-password
 * Sends a single-use password reset link via SMTP if the email exists.
 */
async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body?.email ?? '').trim();
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Masukkan alamat email yang valid.' });
    }

    const result = await db.query(
      `
      SELECT id, name AS username, email, password_hash, is_active
      FROM users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1
      `,
      [email]
    );

    if (result.rows.length > 0 && result.rows[0].is_active) {
      const user = result.rows[0];
      // Binding signature to current password_hash makes the reset token single-use without extra DB state
      const resetSecret = `${getJwtSecret()}:${user.password_hash}`;
      const resetToken = jwt.sign(
        { sub: user.id, type: 'password_reset' },
        resetSecret,
        { expiresIn: '15m' }
      );

      const frontendBaseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
      const resetUrl = `${frontendBaseUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;

      await sendPasswordResetEmail({
        to: user.email,
        username: user.username,
        resetUrl,
      });
    }

    return res.json({
      message: 'Jika email terdaftar, tautan reset password telah dikirim.',
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/reset-password
 * Verifies the reset token and updates the user's password hash.
 */
async function resetPassword(req, res, next) {
  try {
    const token = String(req.body?.token ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? req.body?.password ?? '');
    const confirmPassword = String(
      req.body?.confirmPassword ?? req.body?.confirm_password ?? ''
    );

    if (!token) {
      return res.status(400).json({ message: 'Token reset password tidak ditemukan.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password baru minimal 8 karakter.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Konfirmasi password baru tidak cocok.' });
    }

    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !decoded.sub || decoded.type !== 'password_reset') {
      return res.status(400).json({ message: 'Tautan reset password tidak valid atau sudah kadaluarsa.' });
    }

    const result = await db.query(
      `
      SELECT id, password_hash, is_active
      FROM users
      WHERE id = $1
      LIMIT 1
      `,
      [decoded.sub]
    );

    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(400).json({ message: 'Tautan reset password tidak valid.' });
    }

    const user = result.rows[0];
    try {
      const resetSecret = `${getJwtSecret()}:${user.password_hash}`;
      jwt.verify(token, resetSecret);
    } catch {
      return res.status(400).json({
        message: 'Tautan reset password tidak valid, sudah digunakan, atau sudah kadaluarsa.',
      });
    }

    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
    const nextHash = await bcrypt.hash(newPassword, saltRounds);
    await db.query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [nextHash, user.id]);

    return res.json({
      message: 'Password berhasil diubah. Silakan login dengan password baru Anda.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  login,
  me,
  updateProfile,
  logout,
  forgotPassword,
  resetPassword,
};
