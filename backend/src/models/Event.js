import mongoose from 'mongoose';
import {
  BUTTON_STYLES,
  EVENT_CATEGORIES,
  EVENT_MODES,
  EVENT_STATUSES,
  FIELD_TYPES,
  LANDING_TEMPLATES,
  SECTION_TYPES,
} from '../constants.js';

const { Schema } = mongoose;

/*
 * Design note: ticket categories, form fields and the landing page are EMBEDDED in the event.
 * They are always read together with the event, they are small, and they belong to exactly
 * one event, so one document = one read. Registrations can grow without limit, so they
 * live in their own collection (see Registration.js).
 */

const ticketCategorySchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, default: '', maxlength: 300 },
  quantity: { type: Number, required: true, min: 1 },
  sold: { type: Number, default: 0, min: 0 }, // updated atomically when someone registers
});

const formFieldSchema = new Schema(
  {
    fieldId: { type: String, required: true }, // stable key used in registration answers
    label: { type: String, required: true },
    type: { type: String, enum: FIELD_TYPES, required: true },
    required: { type: Boolean, default: false },
    locked: { type: Boolean, default: false }, // name + email cannot be removed
    placeholder: { type: String, default: '' },
    helpText: { type: String, default: '' },
    options: { type: [String], default: [] }, // for select / radio / checkbox
    validation: {
      minLength: Number,
      maxLength: Number,
      min: Number,
      max: Number,
      maxFileSizeMB: Number,
    },
  },
  { _id: false }
);

const sectionSchema = new Schema(
  {
    sectionId: { type: String, required: true },
    type: { type: String, enum: SECTION_TYPES, required: true },
    title: { type: String, required: true },
    visible: { type: Boolean, default: true },
    // Shape depends on `type` (validated with Zod before saving, see validators/event.schemas.js)
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false, minimize: false }
);

const landingPageSchema = new Schema(
  {
    template: { type: String, enum: LANDING_TEMPLATES, default: 'classic' },
    theme: {
      primaryColor: { type: String, default: '#4f46e5' },
      accentColor: { type: String, default: '#f59e0b' },
      backgroundColor: { type: String, default: '#ffffff' },
      textColor: { type: String, default: '#111827' },
      fontFamily: { type: String, default: 'Inter' },
      headingFont: { type: String, default: 'Poppins' },
      buttonStyle: { type: String, enum: BUTTON_STYLES, default: 'rounded' },
    },
    heroHeading: { type: String, default: '' },
    heroSubheading: { type: String, default: '' },
    heroImage: { type: String, default: '' },
    ctaText: { type: String, default: 'Register Now' },
    sections: { type: [sectionSchema], default: [] }, // array order = order on the page
  },
  { _id: false }
);

const eventSchema = new Schema(
  {
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },

    // Basic details
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, maxlength: 5000 },
    category: { type: String, enum: EVENT_CATEGORIES, required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    mode: { type: String, enum: EVENT_MODES, default: 'offline' },
    venue: { type: String, default: '' },
    onlineLink: { type: String, default: '' }, // only shared in the confirmation email
    organizer: {
      name: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
    },
    contact: {
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      website: { type: String, default: '' },
    },

    // Media
    banner: { type: String, default: '' },
    logo: { type: String, default: '' },
    gallery: { type: [String], default: [] },
    promoVideoUrl: { type: String, default: '' },

    // Publishing & registration settings
    status: { type: String, enum: EVENT_STATUSES, default: 'draft', index: true },
    publishedAt: { type: Date, default: null },
    registrationsClosed: { type: Boolean, default: false },
    registrationStart: { type: Date, default: null },
    registrationEnd: { type: Date, default: null },
    maxRegistrations: { type: Number, default: null, min: 1 }, // null = only category limits apply
    registrationsCount: { type: Number, default: 0, min: 0 },

    ticketCategories: { type: [ticketCategorySchema], default: [] },
    formFields: { type: [formFieldSchema], default: [] },
    landingPage: { type: landingPageSchema, default: () => ({}) },

    // Moderation by the platform admin
    takenDown: { type: Boolean, default: false },
    takedownReason: { type: String, default: '' },
  },
  { timestamps: true }
);

eventSchema.index({ organization: 1, startsAt: -1 });

export default mongoose.model('Event', eventSchema);
