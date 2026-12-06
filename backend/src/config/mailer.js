const nodemailer = require('nodemailer');

let cachedTransporter = null;
let cachedMode = null;

function isPlaceholderCredential(val) {
  if (!val) return true;
  const lower = String(val).trim().toLowerCase();
  return (
    lower === '' ||
    lower === 'your_email@gmail.com' ||
    lower === 'your_app_password' ||
    lower === 'changeme'
  );
}

/**
 * Resolves and caches a Nodemailer transporter from .env configuration.
 * Supports SMTP_MODE=ethereal (zero-config local dev inbox) and SMTP_MODE=smtp (Mailpit/MailHog/Gmail).
 */
async function getTransporter() {
  if (cachedTransporter) {
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  const smtpMode = (process.env.SMTP_MODE || 'smtp').trim().toLowerCase();
  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true';
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();

  const shouldUseEthereal =
    smtpMode === 'ethereal' ||
    (process.env.NODE_ENV !== 'production' &&
      host === 'smtp.gmail.com' &&
      (isPlaceholderCredential(user) || isPlaceholderCredential(pass)));

  if (shouldUseEthereal) {
    try {
      const testAccount = await nodemailer.createTestAccount();
      cachedTransporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      cachedMode = 'ethereal';
      console.log(`[SMTP] Local dev Ethereal account ready: ${testAccount.user}`);
      return { transporter: cachedTransporter, mode: cachedMode };
    } catch (err) {
      console.warn(
        `[SMTP] Could not create Ethereal account (${err.message}); falling back to JSON console transport.`
      );
      cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
      cachedMode = 'console';
      return { transporter: cachedTransporter, mode: cachedMode };
    }
  }

  const transportConfig = {
    host,
    port,
    secure,
  };

  if (!isPlaceholderCredential(user) && !isPlaceholderCredential(pass)) {
    transportConfig.auth = { user, pass };
  }

  cachedTransporter = nodemailer.createTransport(transportConfig);
  cachedMode = 'smtp';
  return { transporter: cachedTransporter, mode: cachedMode };
}

/**
 * Sends a password reset email containing the single-use reset URL.
 */
async function sendPasswordResetEmail({ to, username, resetUrl }) {
  const { transporter, mode } = await getTransporter();
  const from = process.env.MAIL_FROM || 'SmartOrder OMS <no-reply@qaoskreasi.id>';

  const info = await transporter.sendMail({
    from,
    to,
    subject: 'Reset Password - SmartOrder OMS',
    text: [
      `Halo ${username || 'Pengguna'},`,
      '',
      'Kami menerima permintaan untuk mereset password akun SmartOrder OMS Anda.',
      'Klik tautan berikut untuk membuat password baru (berlaku selama 15 menit):',
      resetUrl,
      '',
      'Jika Anda tidak meminta reset password, abaikan email ini.',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; color: #1f2937; max-width: 520px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #2e2a5b; margin-bottom: 12px;">Reset Password SmartOrder OMS</h2>
        <p>Halo <strong>${username || 'Pengguna'}</strong>,</p>
        <p>Kami menerima permintaan untuk mengubah password akun Anda. Klik tombol di bawah ini untuk membuat password baru (berlaku selama 15 menit):</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background-color: #2f89c9; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 6px; font-weight: 600; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #6b7280; word-break: break-all;">Atau salin tautan ini ke browser:<br/>${resetUrl}</p>
        <p style="font-size: 12px; color: #9ca3af; margin-top: 24px;">Jika Anda tidak meminta reset password, silakan abaikan email ini.</p>
      </div>
    `,
  });

  const previewUrl = mode === 'ethereal' ? nodemailer.getTestMessageUrl(info) : null;
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[SMTP] Password reset email queued for ${to} (mode=${mode})`);
    if (previewUrl) {
      console.log(`[SMTP] Ethereal Preview URL: ${previewUrl}`);
    }
    console.log(`[SMTP] Reset URL: ${resetUrl}`);
  }

  return { messageId: info.messageId, previewUrl, mode };
}

module.exports = {
  getTransporter,
  sendPasswordResetEmail,
};
