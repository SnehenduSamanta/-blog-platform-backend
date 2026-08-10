const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465, // true for port 465, false for others
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};


const sendVerificationEmail = async (to, name, token) => {
  const transporter = createTransporter();

  const verificationUrl = `${process.env.BASE_URL}/api/auth/verify-email/${token}`;

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to,
    subject: 'Verify your Blog Platform account',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Welcome to Blog Platform, ${name}!</h2>
        <p>Please verify your email address to activate your account.</p>
        <p>
          <a href="${verificationUrl}"
             style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;
                    text-decoration:none;border-radius:6px;">
            Verify Email
          </a>
        </p>
        <p>Or copy this link into your browser:</p>
        <p>${verificationUrl}</p>
        <p>This link will expire in ${process.env.EMAIL_TOKEN_EXPIRES_IN_MINUTES || 30} minutes.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.error(`emailHelper.sendVerificationEmail failed: ${err.message}`);
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] Verification link for ${to}: ${verificationUrl}`);
    } else {
      throw err;
    }
  }
};

module.exports = {sendVerificationEmail,createTransporter};
