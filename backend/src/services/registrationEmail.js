import { env } from '../config/env.js';
import { escapeHtml, formatEventWhen } from '../utils/format.js';
import { sendMail } from './mailer.js';
import { buildTicketPdf } from './ticketPdf.js';

/** Sends the confirmation email with the PDF ticket attached. */
export async function sendRegistrationEmail(registration, event) {
  const when = formatEventWhen(event.startsAt, event.endsAt, env.timezone);
  const where = event.mode === 'online' ? 'Online' : event.venue;
  const ticketUrl = `${env.clientUrl}/ticket/${registration.registrationId}`;
  const color = event.landingPage?.theme?.primaryColor || '#4f46e5';
  const joinLink = event.mode === 'online' && event.onlineLink ? event.onlineLink : '';

  const rows = [
    ['Registration ID', registration.registrationId],
    ['Ticket', registration.ticketCategory.name],
    ['When', when],
    ['Where', where],
  ];

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
    <div style="background:${color};color:#fff;padding:24px">
      <p style="margin:0;font-size:13px;letter-spacing:2px">REGISTRATION CONFIRMED</p>
      <h1 style="margin:8px 0 0;font-size:22px">${escapeHtml(event.name)}</h1>
    </div>
    <div style="padding:24px;color:#111827">
      <p>Hi ${escapeHtml(registration.name)},</p>
      <p>You're registered! Here are your details:</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="padding:6px 0;color:#6b7280">${label}</td><td style="padding:6px 0;font-weight:bold">${escapeHtml(value)}</td></tr>`
          )
          .join('')}
      </table>
      ${joinLink ? `<p>Join link: <a href="${escapeHtml(joinLink)}">${escapeHtml(joinLink)}</a></p>` : ''}
      <p style="margin-top:24px">
        <a href="${escapeHtml(ticketUrl)}" style="background:${color};color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">View your ticket</a>
      </p>
      <p style="color:#6b7280;font-size:13px">Your ticket with a QR code is attached to this email as a PDF.</p>
    </div>
  </div>`;

  const text = [
    `Hi ${registration.name},`,
    `You're registered for ${event.name}.`,
    ...rows.map(([label, value]) => `${label}: ${value}`),
    joinLink ? `Join link: ${joinLink}` : '',
    `View your ticket: ${ticketUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  const pdf = await buildTicketPdf({ registration, event, timeZone: env.timezone });

  await sendMail({
    to: registration.email,
    subject: `You're registered: ${event.name}`,
    html,
    text,
    attachments: [{ filename: `ticket-${registration.registrationId}.pdf`, content: pdf }],
  });
}
