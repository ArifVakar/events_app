import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Organization from '../models/Organization.js';
import Registration from '../models/Registration.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/format.js';

function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Not found.');
}

/** Turns [{ _id, count }] from an aggregation into { id: count }. */
const countsById = (rows) => Object.fromEntries(rows.map((row) => [String(row._id), row.count]));

// GET /api/admin/stats
export const getPlatformStats = asyncHandler(async (_req, res) => {
  const [organizations, activeOrganizations, events, publishedEvents, takenDownEvents, registrations] =
    await Promise.all([
      Organization.countDocuments(),
      Organization.countDocuments({ isActive: true }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'published', takenDown: false }),
      Event.countDocuments({ takenDown: true }),
      Registration.countDocuments(),
    ]);
  res.json({ organizations, activeOrganizations, events, publishedEvents, takenDownEvents, registrations });
});

// GET /api/admin/organizations
export const listOrganizations = asyncHandler(async (_req, res) => {
  const [organizations, eventCounts, registrationCounts] = await Promise.all([
    Organization.find().sort({ createdAt: -1 }).lean(),
    Event.aggregate([{ $group: { _id: '$organization', count: { $sum: 1 } } }]),
    Registration.aggregate([{ $group: { _id: '$organization', count: { $sum: 1 } } }]),
  ]);
  const events = countsById(eventCounts);
  const registrations = countsById(registrationCounts);

  res.json({
    organizations: organizations.map((org) => ({
      ...org,
      eventCount: events[String(org._id)] || 0,
      registrationCount: registrations[String(org._id)] || 0,
    })),
  });
});

// PATCH /api/admin/organizations/:id/status  { isActive }
export const setOrganizationStatus = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const organization = await Organization.findByIdAndUpdate(
    req.params.id,
    { isActive: req.body.isActive },
    { new: true }
  );
  if (!organization) throw new AppError(404, 'Organization not found.');
  res.json({ organization });
});

// GET /api/admin/events?search=&filter=all|published|takenDown
export const listAllEvents = asyncHandler(async (req, res) => {
  const { search, filter } = req.query;
  const query = {};
  if (filter === 'published') Object.assign(query, { status: 'published', takenDown: false });
  if (filter === 'takenDown') query.takenDown = true;
  if (typeof search === 'string' && search.trim()) query.name = new RegExp(escapeRegex(search.trim()), 'i');

  const events = await Event.find(query)
    .sort({ createdAt: -1 })
    .select('name slug status startsAt registrationsCount takenDown takedownReason organization createdAt')
    .populate('organization', 'name email');
  res.json({ events });
});

// PATCH /api/admin/events/:id/takedown  { takenDown, reason }
export const setEventTakedown = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const { takenDown, reason } = req.body;
  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { takenDown, takedownReason: takenDown ? reason : '' },
    { new: true }
  ).select('name slug status takenDown takedownReason');
  if (!event) throw new AppError(404, 'Event not found.');
  res.json({ event });
});
