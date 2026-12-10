// Mirrors backend/src/constants.js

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

export const FONTS = ['Inter', 'Poppins', 'Montserrat', 'DM Sans', 'Space Grotesk', 'Playfair Display', 'Lora', 'Roboto Slab'];

export const TEMPLATES = [
  { id: 'classic', name: 'Classic', description: 'Full-width banner, centered text, alternating sections.' },
  { id: 'modern', name: 'Modern', description: 'Split hero with a sticky registration card on the side.' },
  { id: 'minimal', name: 'Minimal', description: 'Clean single column with lots of white space.' },
];

export const BUTTON_STYLES = [
  { id: 'rounded', name: 'Rounded' },
  { id: 'pill', name: 'Pill' },
  { id: 'square', name: 'Square' },
];

export const COLOR_PRESETS = [
  { name: 'Indigo', primaryColor: '#4f46e5', accentColor: '#f59e0b', backgroundColor: '#ffffff', textColor: '#111827' },
  { name: 'Ocean', primaryColor: '#0e7490', accentColor: '#22d3ee', backgroundColor: '#f8fafc', textColor: '#0f172a' },
  { name: 'Sunset', primaryColor: '#e11d48', accentColor: '#fb923c', backgroundColor: '#fffbf5', textColor: '#1f2937' },
  { name: 'Forest', primaryColor: '#15803d', accentColor: '#a3e635', backgroundColor: '#ffffff', textColor: '#14532d' },
  { name: 'Night', primaryColor: '#a78bfa', accentColor: '#f472b6', backgroundColor: '#0f172a', textColor: '#e2e8f0' },
];

/*
 * Landing page section types. The builder reads this config to render the right inputs,
 * so adding a new section type is mostly adding an entry here (+ a renderer).
 *  fields    -> simple inputs stored in section.data
 *  list      -> repeatable items stored in section.data[list.key]
 *  imageList -> list of uploaded images stored in section.data[imageList]
 */
export const SECTION_TYPES = {
  about: {
    label: 'About the Event',
    fields: [
      { key: 'body', label: 'Description', type: 'textarea' },
      { key: 'image', label: 'Image (optional)', type: 'image' },
    ],
  },
  highlights: {
    label: 'Highlights',
    list: {
      key: 'items',
      itemLabel: 'Highlight',
      fields: [
        { key: 'title', label: 'Title' },
        { key: 'description', label: 'Description', type: 'textarea' },
      ],
    },
  },
  schedule: {
    label: 'Event Schedule',
    list: {
      key: 'items',
      itemLabel: 'Session',
      fields: [
        { key: 'time', label: 'Time', placeholder: '10:00 AM' },
        { key: 'title', label: 'Title' },
        { key: 'speaker', label: 'Speaker (optional)' },
        { key: 'description', label: 'Description (optional)', type: 'textarea' },
      ],
    },
  },
  speakers: {
    label: 'Speakers / Guests',
    list: {
      key: 'items',
      itemLabel: 'Speaker',
      fields: [
        { key: 'name', label: 'Name' },
        { key: 'role', label: 'Role / Company' },
        { key: 'bio', label: 'Short bio', type: 'textarea' },
        { key: 'photo', label: 'Photo', type: 'image', aspect: 'square' },
      ],
    },
  },
  sponsors: {
    label: 'Sponsors',
    list: {
      key: 'items',
      itemLabel: 'Sponsor',
      fields: [
        { key: 'name', label: 'Name' },
        { key: 'tier', label: 'Tier', placeholder: 'Gold, Silver...' },
        { key: 'url', label: 'Website', placeholder: 'https://' },
        { key: 'logo', label: 'Logo', type: 'image', aspect: 'square' },
      ],
    },
  },
  venue: {
    label: 'Venue Details',
    fields: [
      { key: 'address', label: 'Address' },
      { key: 'details', label: 'Directions / details', type: 'textarea' },
      {
        key: 'mapUrl',
        label: 'Map link',
        placeholder: 'https://',
        hint: 'A Google Maps "embed" link shows a map on the page; any other link shows a button.',
      },
    ],
  },
  faqs: {
    label: 'FAQs',
    list: {
      key: 'items',
      itemLabel: 'Question',
      fields: [
        { key: 'question', label: 'Question' },
        { key: 'answer', label: 'Answer', type: 'textarea' },
      ],
    },
  },
  contact: {
    label: 'Contact Information',
    fields: [
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'website', label: 'Website', placeholder: 'https://' },
      { key: 'note', label: 'Note', placeholder: 'We reply within a day.' },
    ],
  },
  gallery: { label: 'Image Gallery', imageList: 'images' },
  custom: {
    label: 'Custom Section',
    fields: [
      { key: 'body', label: 'Text', type: 'textarea' },
      { key: 'image', label: 'Image (optional)', type: 'image' },
    ],
  },
};

/** Empty data object for a new section of this type. */
export function emptySectionData(type) {
  const config = SECTION_TYPES[type];
  if (config.list) return { [config.list.key]: [] };
  if (config.imageList) return { [config.imageList]: [] };
  return Object.fromEntries(config.fields.map((field) => [field.key, '']));
}

export const FIELD_TYPE_OPTIONS = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Dropdown' },
  { value: 'radio', label: 'Radio buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File upload' },
];

// One-click fields from the assignment's list
export const FIELD_PRESETS = [
  { fieldId: 'phone', label: 'Phone Number', type: 'phone' },
  { fieldId: 'college', label: 'College / University', type: 'text' },
  { fieldId: 'course', label: 'Course / Branch', type: 'text' },
  { fieldId: 'yearOfStudy', label: 'Year of Study', type: 'select', options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduated'] },
  { fieldId: 'company', label: 'Company', type: 'text' },
  { fieldId: 'designation', label: 'Designation', type: 'text' },
  { fieldId: 'age', label: 'Age', type: 'number', validation: { min: 1, max: 120 } },
  { fieldId: 'gender', label: 'Gender', type: 'radio', options: ['Female', 'Male', 'Other', 'Prefer not to say'] },
  { fieldId: 'address', label: 'Address', type: 'textarea' },
];

export const REGISTRATION_STATE_LABELS = {
  open: { label: 'Registrations open', color: 'green' },
  closed: { label: 'Registrations closed', color: 'amber' },
  sold_out: { label: 'Sold out', color: 'red' },
  ended: { label: 'Registrations ended', color: 'gray' },
  not_started: { label: 'Opens soon', color: 'blue' },
  unpublished: { label: 'Not published', color: 'gray' },
  cancelled: { label: 'Cancelled', color: 'red' },
  unavailable: { label: 'Taken down', color: 'red' },
};
