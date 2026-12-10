/**
 * Pure helpers that decide whether an event accepts registrations right now
 * and how many seats are left. Used by the public page, the register endpoint
 * and the organizer dashboard, so the rules live in one place.
 */

function eventSeatsLeft(event) {
  if (event.maxRegistrations == null) return Infinity;
  return Math.max(0, event.maxRegistrations - (event.registrationsCount || 0));
}

/** Seats left in one ticket category (also limited by the event-wide maximum). */
export function categoryRemaining(event, category) {
  const left = Math.max(0, category.quantity - (category.sold || 0));
  return Math.min(left, eventSeatsLeft(event));
}

/** Total seats left across all categories. */
export function getSeatsRemaining(event) {
  const categoriesLeft = (event.ticketCategories || []).reduce(
    (sum, category) => sum + Math.max(0, category.quantity - (category.sold || 0)),
    0
  );
  return Math.min(categoriesLeft, eventSeatsLeft(event));
}

/** Total seats the event can hold. */
export function getCapacity(event) {
  const total = (event.ticketCategories || []).reduce((sum, category) => sum + category.quantity, 0);
  return event.maxRegistrations == null ? total : Math.min(total, event.maxRegistrations);
}

/** Registrations close at the chosen end date, or when the event starts if none was set. */
export function getRegistrationEnd(event) {
  return event.registrationEnd || event.startsAt || null;
}

export function getRegistrationState(event, now = new Date()) {
  const state = (open, code, message) => ({ open, code, message });

  if (event.takenDown) return state(false, 'unavailable', 'This event is no longer available.');
  if (event.status === 'cancelled') return state(false, 'cancelled', 'This event has been cancelled.');
  if (event.status !== 'published') return state(false, 'unpublished', 'Registrations are not open yet.');
  if (event.registrationsClosed) return state(false, 'closed', 'Registrations are closed for this event.');
  if (event.registrationStart && now < new Date(event.registrationStart)) {
    return state(false, 'not_started', 'Registrations have not opened yet.');
  }
  const end = getRegistrationEnd(event);
  if (end && now > new Date(end)) return state(false, 'ended', 'Registrations for this event have ended.');
  if (getSeatsRemaining(event) <= 0) return state(false, 'sold_out', 'All seats are taken. Registrations are full.');

  return state(true, 'open', 'Registrations are open.');
}
