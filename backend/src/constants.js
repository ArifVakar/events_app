// Single place for the fixed lists the API accepts. The frontend mirrors these in src/lib/constants.js.
export { FIELD_TYPES, OPTION_TYPES } from './utils/formValidation.js';

export const EVENT_CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Seminar',
  'Webinar',
  'Meetup',
  'Cultural',
  'Sports',
  'Concert',
  'Exhibition',
  'Networking',
  'Other',
];

export const EVENT_MODES = ['offline', 'online'];
export const EVENT_STATUSES = ['draft', 'published', 'cancelled'];

export const LANDING_TEMPLATES = ['classic', 'modern', 'minimal'];
export const FONTS = [
  'Inter',
  'Poppins',
  'Montserrat',
  'DM Sans',
  'Space Grotesk',
  'Playfair Display',
  'Lora',
  'Roboto Slab',
];
export const BUTTON_STYLES = ['rounded', 'pill', 'square'];

export const SECTION_TYPES = [
  'about',
  'highlights',
  'schedule',
  'speakers',
  'sponsors',
  'venue',
  'faqs',
  'contact',
  'gallery',
  'custom',
];

// Form fields every event must keep: we need a name and an email for the
// registration record and for the confirmation email.
export const LOCKED_FIELDS = {
  fullName: { type: 'text' },
  email: { type: 'email' },
};
