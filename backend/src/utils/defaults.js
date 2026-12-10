import { shortId } from './ids.js';

// Every new event starts with these so the organizer has a working page immediately.

export const DEFAULT_FORM_FIELDS = [
  { fieldId: 'fullName', label: 'Full Name', type: 'text', required: true, locked: true, placeholder: 'Your full name' },
  { fieldId: 'email', label: 'Email Address', type: 'email', required: true, locked: true, placeholder: 'you@example.com' },
  { fieldId: 'phone', label: 'Phone Number', type: 'phone', required: true, placeholder: '+91 98765 43210' },
];

export const DEFAULT_TICKET_CATEGORIES = [{ name: 'General Admission', description: '', quantity: 100 }];

export function buildDefaultLandingPage(event) {
  const sections = [
    { sectionId: shortId(), type: 'about', title: 'About the Event', visible: true, data: { body: event.description, image: '' } },
    {
      sectionId: shortId(),
      type: 'venue',
      title: event.mode === 'online' ? 'How to Join' : 'Venue Details',
      visible: true,
      data: {
        address: event.mode === 'online' ? 'Online event - the joining link is sent in your confirmation email.' : event.venue,
        details: '',
        mapUrl: '',
      },
    },
    {
      sectionId: shortId(),
      type: 'contact',
      title: 'Contact Information',
      visible: true,
      data: {
        email: event.contact?.email || event.organizer?.email || '',
        phone: event.contact?.phone || event.organizer?.phone || '',
        website: event.contact?.website || '',
        note: '',
      },
    },
  ];

  return {
    template: 'classic',
    theme: {
      primaryColor: '#4f46e5',
      accentColor: '#f59e0b',
      backgroundColor: '#ffffff',
      textColor: '#111827',
      fontFamily: 'Inter',
      headingFont: 'Poppins',
      buttonStyle: 'rounded',
    },
    heroHeading: event.name,
    heroSubheading: event.description.length > 160 ? `${event.description.slice(0, 157)}...` : event.description,
    heroImage: '',
    ctaText: 'Register Now',
    sections,
  };
}
