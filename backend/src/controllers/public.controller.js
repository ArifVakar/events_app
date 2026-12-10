import mongoose from 'mongoose';
import QRCode from 'qrcode';
import { env } from '../config/env.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { sendRegistrationEmail } from '../services/registrationEmail.js';
import { releaseSeat, reserveSeat } from '../services/seats.js';
import { buildTicketPdf, ticketQrData } from '../services/ticketPdf.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateAnswers } from '../utils/formValidation.js';
import { REGISTRATION_ID_PATTERN, generateRegistrationId } from '../utils/ids.js';
import { toPublicEvent } from '../utils/publicEvent.js';
import { getRegistrationState } from '../utils/registrationState.js';

/**
 * Finds an event that visitors are allowed to see: published (or cancelled after being
 * published, so people see the cancellation), not taken down, and its organization is active.
 */
async function findVisibleEvent(slug) {
  const event = await Event.findOne({
    slug: String(slug).toLowerCase(),
    takenDown: false,
    $or: [{ status: 'published' }, { status: 'cancelled', publishedAt: { $ne: null } }],
  }).populate('organization', 'name logo isActive');

  if (!event || !event.organization?.isActive) {
    throw new AppError(404, 'This event does not exist or is not published.');
  }
  return event;
}

// GET /api/public/events/:slug
export const getPublicEvent = asyncHandler(async (req, res) => {
  const event = await findVisibleEvent(req.params.slug);
  res.json({ event: toPublicEvent(event, event.organization) });
});

// POST /api/public/events/:slug/register
// multipart/form-data: ticketCategoryId, answers (JSON string), and file_<fieldId> for file fields
export const registerForEvent = asyncHandler(async (req, res) => {
  const event = await findVisibleEvent(req.params.slug);

  // 1. Is the event open for registrations right now? (published, dates, seats...)
  const state = getRegistrationState(event);
  if (!state.open) throw new AppError(400, state.message);

  // 2. Ticket category
  const { ticketCategoryId } = req.body;
  const category = mongoose.isValidObjectId(ticketCategoryId) ? event.ticketCategories.id(ticketCategoryId) : null;
  if (!category) throw new AppError(400, 'Please choose a ticket category.', { ticketCategoryId: 'Please choose a ticket category.' });

  // 3. Answers + uploaded files
  let answers;
  try {
    answers = JSON.parse(req.body.answers || '{}');
  } catch {
    throw new AppError(400, 'Invalid form data.');
  }
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) throw new AppError(400, 'Invalid form data.');

  const fileFields = new Set(event.formFields.filter((f) => f.type === 'file').map((f) => f.fieldId));
  for (const file of req.files || []) {
    const fieldId = file.fieldname.replace(/^file_/, '');
    if (!fileFields.has(fieldId)) throw new AppError(400, 'Unexpected file upload.');
    answers[fieldId] = { filename: file.filename, originalName: file.originalname, mimetype: file.mimetype, size: file.size };
  }
  // A visitor cannot fake a file answer with plain JSON
  for (const fieldId of fileFields) {
    if (!(req.files || []).some((f) => f.fieldname === `file_${fieldId}`)) delete answers[fieldId];
  }

  // 4. Validate against the organizer's form (same rules the browser used)
  const { isValid, errors, values } = validateAnswers(event.formFields, answers);
  if (!isValid) throw new AppError(400, 'Please fix the highlighted fields.', errors);

  if (await Registration.exists({ event: event._id, email: values.email })) {
    throw new AppError(409, 'This email is already registered for this event.', { email: 'Already registered.' });
  }

  // 5. Take a seat atomically, then save the registration
  const reserved = await reserveSeat(event, category);
  if (!reserved) throw new AppError(409, `Sorry, there are no seats left for "${category.name}".`);

  let registration;
  try {
    registration = await Registration.create({
      registrationId: generateRegistrationId(),
      event: event._id,
      organization: event.organization._id,
      ticketCategory: { categoryId: category._id, name: category.name },
      name: values.fullName,
      email: values.email,
      phone: values.phone || '',
      answers: event.formFields
        .filter((field) => values[field.fieldId] !== undefined)
        .map((field) => ({ fieldId: field.fieldId, label: field.label, type: field.type, value: values[field.fieldId] })),
    });
  } catch (err) {
    await releaseSeat(event._id, category._id); // give the seat back
    throw err;
  }

  // 6. Email in the background - a slow or failing mail server must not fail the registration.
  sendRegistrationEmail(registration, event)
    .then(() => Registration.updateOne({ _id: registration._id }, { emailSent: true }))
    .catch((err) => console.error(`[mail] Could not send confirmation for ${registration.registrationId}:`, err.message));

  res.status(201).json({ registrationId: registration.registrationId });
});

async function findTicket(registrationId) {
  const id = String(registrationId).toUpperCase();
  if (!REGISTRATION_ID_PATTERN.test(id)) throw new AppError(404, 'Ticket not found.');

  const registration = await Registration.findOne({ registrationId: id }).populate(
    'event',
    'name slug startsAt endsAt mode venue banner landingPage.theme'
  );
  if (!registration || !registration.event) throw new AppError(404, 'Ticket not found.');
  return registration;
}

// GET /api/public/tickets/:registrationId - data for the confirmation / ticket page
export const getTicket = asyncHandler(async (req, res) => {
  const registration = await findTicket(req.params.registrationId);
  const event = registration.event;
  const qrCode = await QRCode.toDataURL(ticketQrData(registration), { margin: 1, width: 260 });

  res.json({
    ticket: {
      registrationId: registration.registrationId,
      name: registration.name,
      ticketCategory: registration.ticketCategory.name,
      registeredAt: registration.createdAt,
      event: {
        name: event.name,
        slug: event.slug,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        mode: event.mode,
        venue: event.venue,
        banner: event.banner,
        primaryColor: event.landingPage?.theme?.primaryColor || '#4f46e5',
      },
    },
    qrCode,
  });
});

// GET /api/public/tickets/:registrationId/pdf - downloadable ticket
export const getTicketPdf = asyncHandler(async (req, res) => {
  const registration = await findTicket(req.params.registrationId);
  const pdf = await buildTicketPdf({ registration, event: registration.event, timeZone: env.timezone });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="ticket-${registration.registrationId}.pdf"`);
  res.send(pdf);
});
