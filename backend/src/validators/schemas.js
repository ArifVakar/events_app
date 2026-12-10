import { z } from 'zod';
import {
  BUTTON_STYLES,
  EVENT_CATEGORIES,
  EVENT_MODES,
  FIELD_TYPES,
  FONTS,
  LANDING_TEMPLATES,
  LOCKED_FIELDS,
  OPTION_TYPES,
} from '../constants.js';
import { PHONE_REGEX, isValidPhone } from '../utils/formValidation.js';

/* ---------- small reusable pieces ---------- */

const text = (max) => z.string().trim().max(max, `Must be at most ${max} characters.`).default('');
const email = z.string().trim().toLowerCase().email('Please enter a valid email address.');
const optionalEmail = z.union([email, z.literal('')]).default('');
const phone = z
  .string()
  .trim()
  .refine((v) => PHONE_REGEX.test(v) && isValidPhone(v), 'Please enter a valid phone number (7-15 digits).');
const optionalPhone = z.union([phone, z.literal('')]).default('');
const url = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Must be a valid link starting with http:// or https://')
  .default('');
// Images are either our own uploads or an external https link
const image = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/uploads/images/') || /^https?:\/\/\S+$/i.test(v), 'Invalid image.')
  .default('');
// "" or null from a form means "no date"
const optionalDate = z.preprocess((v) => (v === '' || v === undefined ? null : v), z.coerce.date().nullable());
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id.');

/* ---------- auth ---------- */

export const registerOrgSchema = z.object({
  name: z.string().trim().min(2, 'Organization name is required.').max(120),
  email,
  phone,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(100)
    .regex(/[A-Za-z]/, 'Password must contain a letter.')
    .regex(/\d/, 'Password must contain a number.'),
  description: text(2000),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required.').max(100),
});

/* ---------- event details ---------- */

export const eventDetailsSchema = z
  .object({
    name: z.string().trim().min(3, 'Event name must be at least 3 characters.').max(120),
    description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(5000),
    category: z.enum(EVENT_CATEGORIES, { message: 'Please choose a category.' }),
    startsAt: z.coerce.date({ message: 'Start date and time are required.' }),
    endsAt: z.coerce.date({ message: 'End time is required.' }),
    mode: z.enum(EVENT_MODES),
    venue: text(300),
    onlineLink: url,
    organizer: z.object({
      name: z.string().trim().min(2, 'Organizer name is required.').max(120),
      email,
      phone: optionalPhone,
    }),
    contact: z.object({
      email: optionalEmail,
      phone: optionalPhone,
      website: url,
    }),
    banner: image,
    logo: image,
    gallery: z.array(image).max(12, 'At most 12 images.').default([]),
    promoVideoUrl: url,
  })
  .superRefine((data, ctx) => {
    if (data.endsAt <= data.startsAt) {
      ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'End time must be after the start time.' });
    }
    if (data.mode === 'offline' && !data.venue) {
      ctx.addIssue({ code: 'custom', path: ['venue'], message: 'Venue is required for offline events.' });
    }
  });

/* ---------- landing page ---------- */

const SECTION_DATA = {
  about: z.object({ body: text(5000), image }),
  highlights: z.object({
    items: z.array(z.object({ title: text(100), description: text(300) })).max(20).default([]),
  }),
  schedule: z.object({
    items: z
      .array(z.object({ time: text(40), title: text(150), description: text(500), speaker: text(100) }))
      .max(50)
      .default([]),
  }),
  speakers: z.object({
    items: z.array(z.object({ name: text(100), role: text(150), bio: text(600), photo: image })).max(40).default([]),
  }),
  sponsors: z.object({
    items: z.array(z.object({ name: text(100), tier: text(50), logo: image, url })).max(40).default([]),
  }),
  venue: z.object({ address: text(300), details: text(1000), mapUrl: url }),
  faqs: z.object({
    items: z.array(z.object({ question: text(200), answer: text(1000) })).max(30).default([]),
  }),
  contact: z.object({ email: optionalEmail, phone: text(30), website: url, note: text(300) }),
  gallery: z.object({ images: z.array(image).max(20).default([]) }),
  custom: z.object({ body: text(5000), image }),
};

// One schema per section type; "type" decides which data shape is allowed.
const sectionSchema = z.discriminatedUnion(
  'type',
  Object.entries(SECTION_DATA).map(([type, data]) =>
    z.object({
      sectionId: z.string().min(1).max(40),
      type: z.literal(type),
      title: z.string().trim().min(1, 'Section title is required.').max(100),
      visible: z.boolean().default(true),
      data,
    })
  )
);

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex color like #4f46e5.');

export const landingPageSchema = z.object({
  template: z.enum(LANDING_TEMPLATES),
  theme: z.object({
    primaryColor: hexColor,
    accentColor: hexColor,
    backgroundColor: hexColor,
    textColor: hexColor,
    fontFamily: z.enum(FONTS),
    headingFont: z.enum(FONTS),
    buttonStyle: z.enum(BUTTON_STYLES),
  }),
  heroHeading: text(150),
  heroSubheading: text(300),
  heroImage: image,
  ctaText: z.string().trim().min(1, 'Button text is required.').max(40),
  sections: z.array(sectionSchema).max(30),
});

/* ---------- registration form builder ---------- */

const optionalNumber = z.number().nullish();

const formFieldSchema = z
  .object({
    fieldId: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/, 'Invalid field id.'),
    label: z.string().trim().min(1, 'Field label is required.').max(100),
    type: z.enum(FIELD_TYPES),
    required: z.boolean().default(false),
    placeholder: text(150),
    helpText: text(300),
    options: z.array(z.string().trim().min(1, 'Options cannot be empty.').max(100)).max(50).default([]),
    validation: z
      .object({
        minLength: optionalNumber,
        maxLength: optionalNumber,
        min: optionalNumber,
        max: optionalNumber,
        maxFileSizeMB: z.number().min(1).max(5).nullish(),
      })
      .default({}),
  })
  .superRefine((field, ctx) => {
    if (OPTION_TYPES.includes(field.type)) {
      if (field.options.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: `"${field.label}" needs at least one option.` });
      }
      const unique = new Set(field.options.map((o) => o.toLowerCase()));
      if (unique.size !== field.options.length) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: `"${field.label}" has duplicate options.` });
      }
    }
    const { minLength, maxLength, min, max } = field.validation;
    if (minLength != null && maxLength != null && minLength > maxLength) {
      ctx.addIssue({ code: 'custom', path: ['validation'], message: `"${field.label}": min length is above max length.` });
    }
    if (min != null && max != null && min > max) {
      ctx.addIssue({ code: 'custom', path: ['validation'], message: `"${field.label}": minimum is above maximum.` });
    }
  });

export const formSchema = z
  .object({ fields: z.array(formFieldSchema).min(1).max(40, 'At most 40 fields.') })
  .superRefine(({ fields }, ctx) => {
    const ids = fields.map((f) => f.fieldId);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: 'custom', path: ['fields'], message: 'Two fields have the same id.' });
    }
    for (const fieldId of Object.keys(LOCKED_FIELDS)) {
      if (!ids.includes(fieldId)) {
        ctx.addIssue({ code: 'custom', path: ['fields'], message: 'The Full Name and Email fields cannot be removed.' });
      }
    }
    const phoneField = fields.find((f) => f.fieldId === 'phone');
    if (phoneField && phoneField.type !== 'phone') {
      ctx.addIssue({ code: 'custom', path: ['fields'], message: 'The Phone field must keep the phone type.' });
    }
  });

/* ---------- tickets & capacity ---------- */

export const ticketsSchema = z
  .object({
    ticketCategories: z
      .array(
        z.object({
          _id: objectId.optional(),
          name: z.string().trim().min(1, 'Ticket name is required.').max(60),
          description: text(300),
          quantity: z.coerce.number().int('Must be a whole number.').min(1, 'Quantity must be at least 1.').max(100000),
        })
      )
      .min(1, 'Add at least one ticket category.')
      .max(20),
    maxRegistrations: z.preprocess(
      (v) => (v === '' || v === undefined ? null : v),
      z.coerce.number().int().min(1, 'Must be at least 1.').max(1000000).nullable()
    ),
    registrationStart: optionalDate,
    registrationEnd: optionalDate,
  })
  .superRefine((data, ctx) => {
    if (data.registrationStart && data.registrationEnd && data.registrationEnd <= data.registrationStart) {
      ctx.addIssue({ code: 'custom', path: ['registrationEnd'], message: 'End date must be after the start date.' });
    }
    const names = data.ticketCategories.map((c) => c.name.toLowerCase());
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: 'custom', path: ['ticketCategories'], message: 'Ticket category names must be unique.' });
    }
  });

/* ---------- status, participants, admin ---------- */

export const statusSchema = z.object({
  action: z.enum(['publish', 'unpublish', 'close-registrations', 'open-registrations', 'cancel']),
});

export const registrationQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.union([objectId, z.literal('')]).optional(),
  from: optionalDate.optional(),
  to: optionalDate.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const orgStatusSchema = z.object({ isActive: z.boolean() });

export const takedownSchema = z.object({
  takenDown: z.boolean(),
  reason: text(300),
});
