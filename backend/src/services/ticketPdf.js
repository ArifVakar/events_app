import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { formatEventWhen } from '../utils/format.js';

export function ticketQrData(registration) {
  // What the QR code contains: the registration id, which staff can look up at the entrance.
  return `EVENTHIVE-TICKET:${registration.registrationId}`;
}

/** Builds a one-page PDF ticket with a QR code and returns it as a Buffer. */
export async function buildTicketPdf({ registration, event, timeZone }) {
  const qrPng = await QRCode.toBuffer(ticketQrData(registration), { margin: 1, width: 400 });
  const color = event.landingPage?.theme?.primaryColor || '#4f46e5';

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', margin: 0 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const width = doc.page.width;
    const left = 32;
    const contentWidth = width - left * 2;

    // Header band
    doc.rect(0, 0, width, 120).fill(color);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10).text('EVENT TICKET', left, 30, { characterSpacing: 2 });
    doc.fontSize(20).text(event.name, left, 50, { width: contentWidth, height: 60, ellipsis: true });

    // Details
    let y = 145;
    const row = (label, value) => {
      doc.fillColor('#6b7280').font('Helvetica').fontSize(9).text(label.toUpperCase(), left, y);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(12).text(value || '-', left, y + 13, { width: contentWidth });
      y = doc.y + 12;
    };
    row('Attendee', registration.name);
    row('Ticket', registration.ticketCategory.name);
    row('When', formatEventWhen(event.startsAt, event.endsAt, timeZone));
    row('Where', event.mode === 'online' ? 'Online event' : event.venue);
    row('Registration ID', registration.registrationId);

    // QR code
    const qrSize = 150;
    const qrTop = Math.max(y + 10, 390);
    doc.image(qrPng, (width - qrSize) / 2, qrTop, { width: qrSize });
    doc
      .fillColor('#6b7280')
      .font('Helvetica')
      .fontSize(9)
      .text('Show this QR code at the entrance.', left, qrTop + qrSize + 8, { width: contentWidth, align: 'center' });

    doc.end();
  });
}
