
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

function checkEmailConfig() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('Email configuration is missing. Check EMAIL_USER and EMAIL_PASS in .env');
  }
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

// Existing OTP email — password reset and verification
const sendOtpEmail = async (email, code, purpose = 'password reset') => {
  checkEmailConfig();

  await transporter.sendMail({
    from: `"Chitkara Carpool" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Your Chitkara Carpool verification code',
    text: `Your verification code for ${purpose} is ${code}. It is valid for 15 minutes. Do not share this code with anyone.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;border:1px solid #eee;border-radius:14px;">
        <h2 style="color:#7959a2;">Chitkara Carpool</h2>
        <p>Your verification code for <b>${escapeHtml(purpose)}</b> is:</p>
        <div style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#7959a2;padding:18px 0;">${escapeHtml(code)}</div>
        <p>This code expires in <b>15 minutes</b>.</p>
        <p style="color:#777;font-size:13px;">Do not share this code with anyone.</p>
      </div>
    `
  });
};

// New notification email — bookings, payments and rides
const sendNotificationEmail = async (email, subject, title, message) => {
  checkEmailConfig();

  await transporter.sendMail({
    from: `"Chitkara Carpool" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    text: `${title}\n\n${message}\n\nChitkara Carpool`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:25px auto;padding:28px;border:1px solid #eee;border-radius:16px;">
        <h2 style="color:#7959a2;margin-top:0;">Chitkara Carpool</h2>
        <div style="background:#f7f2fc;padding:20px;border-radius:12px;">
          <h3 style="color:#49345f;margin-top:0;">${escapeHtml(title)}</h3>
          <p style="color:#444;line-height:1.7;">${escapeHtml(message).replace(/\n/g, '<br>')}</p>
        </div>
        <p style="color:#888;font-size:12px;margin-top:24px;">
          This is an automated notification from Chitkara Carpool.
        </p>
      </div>
    `
  });
};

module.exports = {
  sendOtpEmail,
  sendNotificationEmail
};
