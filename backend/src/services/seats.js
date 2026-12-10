import Event from '../models/Event.js';

/**
 * Takes one seat in a ticket category - safely, even if many people register at the same second.
 *
 * Reading the seat count and then saving would allow overselling: two requests could both
 * read "1 seat left". Instead we use ONE atomic MongoDB update whose filter only matches
 * while seats are still free. If the filter doesn't match, no seat is taken and we get null.
 */
export async function reserveSeat(event, category) {
  const filter = {
    _id: event._id,
    status: 'published',
    registrationsClosed: false,
    takenDown: false,
    ticketCategories: {
      $elemMatch: { _id: category._id, quantity: category.quantity, sold: { $lt: category.quantity } },
    },
  };
  if (event.maxRegistrations != null) {
    filter.maxRegistrations = event.maxRegistrations;
    filter.registrationsCount = { $lt: event.maxRegistrations };
  }

  return Event.findOneAndUpdate(
    filter,
    { $inc: { 'ticketCategories.$.sold': 1, registrationsCount: 1 } }, // "$" = the category matched above
    { new: true }
  );
}

/** Gives a seat back (used if saving the registration fails after the seat was taken). */
export async function releaseSeat(eventId, categoryId) {
  await Event.updateOne(
    { _id: eventId, 'ticketCategories._id': categoryId },
    { $inc: { 'ticketCategories.$.sold': -1, registrationsCount: -1 } }
  );
}
