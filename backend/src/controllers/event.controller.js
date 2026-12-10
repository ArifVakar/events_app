import { env } from '../config/env.js';
import { LOCKED_FIELDS, OPTION_TYPES } from '../constants.js';
import { removeRegistrationFiles } from '../middleware/upload.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { DEFAULT_FORM_FIELDS, DEFAULT_TICKET_CATEGORIES, buildDefaultLandingPage } from '../utils/defaults.js';
import { escapeRegex } from '../utils/format.js';
import { toPublicEvent } from '../utils/publicEvent.js';
import {
  categoryRemaining,
  getCapacity,
  getRegistrationState,
  getSeatsRemaining,
} from '../utils/registrationState.js';
import { slugify, uniqueSlug } from '../utils/slug.js';

// Fields needed for event cards and lists
const CARD_FIELDS =
  'name slug category startsAt endsAt mode venue banner status publishedAt registrationsClosed registrationStart ' +
  'registrationEnd maxRegistrations registrationsCount ticketCategories takenDown takedownReason';

/** Adds the computed values the dashboard shows (state, seats left...). */
function withComputed(eventDoc) {
  const event = eventDoc.toObject();
  return {
    ...event,
    registrationState: getRegistrationState(event),
    seatsRemaining: getSeatsRemaining(event),
    capacity: getCapacity(event),
  };
}

/**
 * Updates the event with a filter on BOTH id and organization,
 * so even this write can only ever touch the logged-in organization's event.
 */
function updateOwnedEvent(req, update, extraFilter = {}) {
  return Event.findOneAndUpdate({ _id: req.event._id, organization: req.org._id, ...extraFilter }, update, {
    new: true,
    runValidators: true,
  });
}

// GET /api/events?status=&search=
export const listEvents = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = { organization: req.org._id };
  const now = new Date();

  if (['draft', 'published', 'cancelled'].includes(status)) filter.status = status;
  if (status === 'upcoming') filter.endsAt = { $gte: now };
  if (status === 'past') filter.endsAt = { $lt: now };
  if (typeof search === 'string' && search.trim()) filter.name = new RegExp(escapeRegex(search.trim()), 'i');

  const events = await Event.find(filter).sort({ startsAt: -1 }).select(CARD_FIELDS);
  res.json({ events: events.map(withComputed) });
});

// POST /api/events
export const createEvent = asyncHandler(async (req, res) => {
  const slug = await uniqueSlug(slugify(req.body.name), (candidate) => Event.exists({ slug: candidate }));

  const event = await Event.create({
    ...req.body,
    organization: req.org._id,
    slug,
    ticketCategories: DEFAULT_TICKET_CATEGORIES,
    formFields: DEFAULT_FORM_FIELDS,
    landingPage: buildDefaultLandingPage(req.body),
  });

  res.status(201).json({ event: withComputed(event) });
});

// GET /api/events/:id
export const getEvent = (req, res) => {
  res.json({ event: withComputed(req.event) });
};

// GET /api/events/:id/preview - exactly what visitors will see, even before publishing
export const getEventPreview = (req, res) => {
  res.json({ event: toPublicEvent(req.event, req.org) });
};

// PUT /api/events/:id - basic details and media (the public URL/slug stays the same)
export const updateEvent = asyncHandler(async (req, res) => {
  const event = await updateOwnedEvent(req, { $set: req.body });
  res.json({ event: withComputed(event) });
});

// DELETE /api/events/:id - removes the event and all its registrations
export const deleteEvent = asyncHandler(async (req, res) => {
  const registrations = await Registration.find({ event: req.event._id }).select('answers');
  removeRegistrationFiles(registrations);
  await Registration.deleteMany({ event: req.event._id });
  await Event.deleteOne({ _id: req.event._id, organization: req.org._id });
  res.json({ message: 'Event deleted.' });
});

// PUT /api/events/:id/landing-page
export const updateLandingPage = asyncHandler(async (req, res) => {
  const event = await updateOwnedEvent(req, { $set: { landingPage: req.body } });
  res.json({ event: withComputed(event) });
});

// PUT /api/events/:id/form
export const updateForm = asyncHandler(async (req, res) => {
  const fields = req.body.fields.map((field) => {
    const locked = LOCKED_FIELDS[field.fieldId];
    // Name and email are needed for the registration record and email, so they always stay required.
    if (locked) return { ...field, type: locked.type, required: true, locked: true };
    return { ...field, locked: false, options: OPTION_TYPES.includes(field.type) ? field.options : [] };
  });

  const event = await updateOwnedEvent(req, { $set: { formFields: fields } });
  res.json({ event: withComputed(event) });
});

// PUT /api/events/:id/tickets - ticket categories, capacity and registration dates
export const updateTickets = asyncHandler(async (req, res) => {
  const { ticketCategories, maxRegistrations, registrationStart, registrationEnd } = req.body;
  const current = req.event;
  const existing = new Map(current.ticketCategories.map((c) => [String(c._id), c]));
  const keptIds = new Set();

  const categories = ticketCategories.map((category) => {
    if (!category._id) return { ...category, sold: 0 }; // new category

    const old = existing.get(category._id);
    if (!old) throw new AppError(400, 'Unknown ticket category. Please reload the page.');
    if (category.quantity < old.sold) {
      throw new AppError(400, `"${category.name}" already has ${old.sold} registrations, so the quantity can't be lower.`);
    }
    keptIds.add(category._id);
    return { _id: old._id, name: category.name, description: category.description, quantity: category.quantity, sold: old.sold };
  });

  for (const [id, old] of existing) {
    if (!keptIds.has(id) && old.sold > 0) {
      throw new AppError(400, `"${old.name}" can't be removed because people have registered with it.`);
    }
  }
  if (maxRegistrations != null && maxRegistrations < current.registrationsCount) {
    throw new AppError(400, `The limit can't be lower than the ${current.registrationsCount} people already registered.`, {
      maxRegistrations: 'Too low.',
    });
  }

  // The filter on registrationsCount makes sure nobody registered while we were working;
  // otherwise we could overwrite a "sold" counter that just changed.
  const event = await updateOwnedEvent(
    req,
    { $set: { ticketCategories: categories, maxRegistrations, registrationStart, registrationEnd } },
    { registrationsCount: current.registrationsCount }
  );
  if (!event) throw new AppError(409, 'New registrations arrived while saving. Please try again.');

  res.json({ event: withComputed(event) });
});

// PATCH /api/events/:id/status  { action }
export const updateStatus = asyncHandler(async (req, res) => {
  const event = req.event;
  let update;

  switch (req.body.action) {
    case 'publish':
      if (event.takenDown) throw new AppError(400, 'This event was taken down by the platform admin.');
      if (event.status === 'cancelled') throw new AppError(400, 'A cancelled event cannot be published.');
      if (!event.ticketCategories.length) throw new AppError(400, 'Add at least one ticket category before publishing.');
      update = { status: 'published', publishedAt: event.publishedAt || new Date() };
      break;
    case 'unpublish':
      if (event.status === 'cancelled') throw new AppError(400, 'This event is cancelled.');
      update = { status: 'draft' };
      break;
    case 'close-registrations':
      update = { registrationsClosed: true };
      break;
    case 'open-registrations':
      if (event.status === 'cancelled') throw new AppError(400, 'This event is cancelled.');
      update = { registrationsClosed: false };
      break;
    case 'cancel':
      update = { status: 'cancelled', registrationsClosed: true };
      break;
    default:
      throw new AppError(400, 'Unknown action.');
  }

  const updated = await updateOwnedEvent(req, { $set: update });
  res.json({ event: withComputed(updated) });
});

// GET /api/events/:id/stats
export const getEventStats = asyncHandler(async (req, res) => {
  const event = req.event.toObject();

  const [totalRegistrations, perDay] = await Promise.all([
    Registration.countDocuments({ event: event._id }),
    Registration.aggregate([
      { $match: { event: event._id } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: env.timezone } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.json({
    totalRegistrations,
    seatsRemaining: getSeatsRemaining(event),
    capacity: getCapacity(event),
    registrationState: getRegistrationState(event),
    perCategory: event.ticketCategories.map((category) => ({
      id: String(category._id),
      name: category.name,
      quantity: category.quantity,
      sold: category.sold,
      remaining: categoryRemaining(event, category),
    })),
    overTime: perDay.map((day) => ({ date: day._id, count: day.count })),
  });
});
