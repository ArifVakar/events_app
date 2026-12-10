import dotenv from 'dotenv';

dotenv.config();

// Fail fast: the app cannot run safely without these.
const REQUIRED = ['MONGO_URI', 'JWT_SECRET'];
const missing = REQUIRED.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(
    `Missing required environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`
  );
  process.exit(1);
}

const nodeEnv = process.env.NODE_ENV || 'development';
const clientUrls = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientUrls,
  clientUrl: clientUrls[0],
  cookieSameSite: process.env.COOKIE_SAMESITE || 'lax',
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  mailFrom: process.env.MAIL_FROM || 'EventHive <no-reply@eventhive.local>',
  admin: {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },
};

if (env.isProd && env.jwtSecret.length < 32) {
  console.warn('WARNING: JWT_SECRET is short. Use at least 32 random characters in production.');
}
