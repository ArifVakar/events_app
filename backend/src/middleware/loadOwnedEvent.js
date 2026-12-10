import mongoose from 'mongoose';
import Event from '../models/Event.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * ACCESS CONTROL between organizations.
 *
 * Every /api/events/:id/... route runs this first. The query matches on BOTH the event id
 * and the logged-in organization's id, so an organization can never read or change another
 * organization's event (or its registrations) - even by guessing ids in the URL.
 * We answer 404 rather than 403 so we don't reveal that the event exists.
 */
export const loadOwnedEvent = asyncHandler(async (req, _res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Event not found.');

  const event = await Event.findOne({ _id: id, organization: req.org._id });
  if (!event) throw new AppError(404, 'Event not found.');

  req.event = event;
  next();
});
