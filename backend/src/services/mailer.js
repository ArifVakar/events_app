import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter;

/**
 * Uses the SMTP server from .env (Gmail, Mailtrap, Resend, SendGrid... all speak SMTP).
 * If SMTP_HOST is empty we use a "JSON transport" which sends nothing and we print the
 * email to the console instead - handy for local development and demos.
 */
function getTransporter() {
  if (transporter) return transporter;
  if (env.smtp.host) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
    console.log('[mail] SMTP_HOST is not set - emails will be printed to this console instead of being sent.');
  }
  return transporter;
}

export async function sendMail({ to, subject, html, text, attachments }) {
  const info = await getTransporter().sendMail({ from: env.mailFrom, to, subject, html, text, attachments });
  if (!env.smtp.host) {
    console.log(`\n[mail] To: ${to}\n[mail] Subject: ${subject}\n${text}\n`);
  }
  return info;
}
