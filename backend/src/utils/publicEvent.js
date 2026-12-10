import {
  categoryRemaining,
  getCapacity,
  getRegistrationEnd,
  getRegistrationState,
  getSeatsRemaining,
} from './registrationState.js';

/**
 * The shape of an event that anyone on the internet may see.
 * Internal data (sold counts, online link, moderation info, organization id) is left out.
 * The organizer's preview uses the same function, so preview = what visitors will see.
 */
export function toPublicEvent(eventDoc, organization) {
  const event = typeof eventDoc.toObject === 'function' ? eventDoc.toObject() : eventDoc;

  return {
    id: String(event._id),
    slug: event.slug,
    name: event.name,
    description: event.description,
    category: event.category,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    mode: event.mode,
    venue: event.venue,
    organizer: event.organizer,
    contact: event.contact,
    banner: event.banner,
    logo: event.logo,
    gallery: event.gallery,
    promoVideoUrl: event.promoVideoUrl,
    status: event.status,
    organization: organization ? { name: organization.name, logo: organization.logo } : null,
    landingPage: event.landingPage,
    formFields: event.formFields,
    ticketCategories: event.ticketCategories.map((category) => ({
      id: String(category._id),
      name: category.name,
      description: category.description,
      remaining: categoryRemaining(event, category),
    })),
    registration: {
      ...getRegistrationState(event),
      seatsRemaining: getSeatsRemaining(event),
      capacity: getCapacity(event),
      opensAt: event.registrationStart,
      closesAt: getRegistrationEnd(event),
    },
  };
}
