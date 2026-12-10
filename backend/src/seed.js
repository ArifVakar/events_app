/**
 * Fills the database with demo data:  npm run seed
 * - the platform admin (ADMIN_EMAIL / ADMIN_PASSWORD from .env)
 * - demo organization  demo@eventhive.com / Demo@1234   (with 2 events and sample registrations)
 * - second organization other@eventhive.com / Demo@1234 (to test that orgs can't see each other's data)
 * Running it again resets the demo data.
 */
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import Admin from './models/Admin.js';
import Event from './models/Event.js';
import Organization from './models/Organization.js';
import Registration from './models/Registration.js';
import { DEFAULT_FORM_FIELDS, buildDefaultLandingPage } from './utils/defaults.js';
import { generateRegistrationId, shortId } from './utils/ids.js';

const DEMO_PASSWORD = 'Demo@1234';
const DAY = 24 * 60 * 60 * 1000;

const daysFromNow = (days, hour = 10, minute = 0) => {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const section = (type, title, data) => ({ sectionId: shortId(), type, title, visible: true, data });

async function upsertOrganization(data) {
  await Organization.deleteOne({ email: data.email });
  return Organization.create({ ...data, password: DEMO_PASSWORD });
}

async function seed() {
  await connectDB(env.mongoUri);

  // Admin
  if (env.admin.email && env.admin.password) {
    await Admin.deleteOne({ email: env.admin.email.toLowerCase() });
    await Admin.create({ email: env.admin.email, password: env.admin.password });
    console.log(`Admin:        ${env.admin.email} / ${env.admin.password}`);
  }

  // Organizations (and their old demo data)
  const oldOrgs = await Organization.find({ email: { $in: ['demo@eventhive.com', 'other@eventhive.com'] } });
  const oldOrgIds = oldOrgs.map((o) => o._id);
  await Registration.deleteMany({ organization: { $in: oldOrgIds } });
  await Event.deleteMany({ organization: { $in: oldOrgIds } });

  const demo = await upsertOrganization({
    name: 'TechCircle Community',
    email: 'demo@eventhive.com',
    phone: '+91 98765 43210',
    description: 'A student-run tech community organizing hackathons, workshops and meetups.',
  });
  const other = await upsertOrganization({
    name: 'City Arts Club',
    email: 'other@eventhive.com',
    phone: '+91 91234 56789',
    description: 'Cultural events, exhibitions and concerts.',
  });

  // ---------- Event 1: published, upcoming, with a full landing page ----------
  const techfestBase = {
    name: 'TechFest 2027',
    description:
      'TechFest is a two-track student tech festival with talks, hands-on workshops and a 6-hour mini hackathon. Meet engineers, build something cool and win prizes.',
    category: 'Conference',
    startsAt: daysFromNow(60, 9, 30),
    endsAt: daysFromNow(60, 18, 0),
    mode: 'offline',
    venue: 'Main Auditorium, City Engineering College, Bengaluru',
    organizer: { name: 'TechCircle Community', email: 'demo@eventhive.com', phone: '+91 98765 43210' },
    contact: { email: 'hello@techcircle.example', phone: '+91 98765 43210', website: 'https://example.com' },
  };
  const landingPage = buildDefaultLandingPage(techfestBase);
  landingPage.template = 'modern';
  landingPage.heroSubheading = 'Talks, workshops and a mini hackathon - one day, one campus, all things tech.';
  landingPage.sections = [
    section('about', 'About the Event', { body: techfestBase.description, image: '' }),
    section('highlights', 'Highlights', {
      items: [
        { title: '12+ Talks', description: 'Engineers from product companies share real stories.' },
        { title: 'Hands-on Workshops', description: 'Web, AI and cloud - bring your laptop.' },
        { title: 'Mini Hackathon', description: '6 hours, teams of 3, prizes worth Rs. 50,000.' },
      ],
    }),
    section('schedule', 'Event Schedule', {
      items: [
        { time: '09:30 AM', title: 'Registration & Breakfast', description: '', speaker: '' },
        { time: '10:30 AM', title: 'Keynote: Building for India', description: 'How to build products for the next billion users.', speaker: 'Ananya Rao' },
        { time: '12:00 PM', title: 'Workshop: Full-stack in 90 minutes', description: '', speaker: 'Rahul Mehta' },
        { time: '02:00 PM', title: 'Mini Hackathon', description: 'Problem statements announced on stage.', speaker: '' },
        { time: '05:30 PM', title: 'Prizes & Closing', description: '', speaker: '' },
      ],
    }),
    section('speakers', 'Speakers', {
      items: [
        { name: 'Ananya Rao', role: 'Engineering Manager', bio: '10 years building consumer apps.', photo: '' },
        { name: 'Rahul Mehta', role: 'Full-stack Developer', bio: 'Open source contributor and mentor.', photo: '' },
        { name: 'Sara Khan', role: 'ML Engineer', bio: 'Works on speech models for Indian languages.', photo: '' },
      ],
    }),
    section('sponsors', 'Sponsors', {
      items: [
        { name: 'CloudNine Hosting', tier: 'Gold', logo: '', url: '' },
        { name: 'ByteBooks', tier: 'Silver', logo: '', url: '' },
      ],
    }),
    section('venue', 'Venue Details', {
      address: techfestBase.venue,
      details: 'Gate 2 is closest to the auditorium. Parking is available inside the campus.',
      mapUrl: '',
    }),
    section('faqs', 'FAQs', {
      items: [
        { question: 'Is the event free?', answer: 'Yes, all passes are free. Seats are limited.' },
        { question: 'Do I need to bring a laptop?', answer: 'Only for workshops and the hackathon.' },
        { question: 'Will I get a certificate?', answer: 'Yes, every attendee gets a participation certificate.' },
      ],
    }),
    section('contact', 'Contact Information', {
      email: 'hello@techcircle.example',
      phone: '+91 98765 43210',
      website: 'https://example.com',
      note: 'We usually reply within a day.',
    }),
  ];

  const formFields = [
    ...DEFAULT_FORM_FIELDS,
    { fieldId: 'college', label: 'College / University', type: 'text', required: true, placeholder: 'Your college' },
    { fieldId: 'year', label: 'Year of Study', type: 'select', required: true, options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduated'] },
    { fieldId: 'gender', label: 'Gender', type: 'radio', required: false, options: ['Female', 'Male', 'Other', 'Prefer not to say'] },
    { fieldId: 'interests', label: 'Interests', type: 'checkbox', required: false, options: ['Web', 'AI / ML', 'Cloud', 'Design'] },
  ];

  const techfest = await Event.create({
    ...techfestBase,
    organization: demo._id,
    slug: 'techfest-2027',
    status: 'published',
    publishedAt: new Date(),
    ticketCategories: [
      { name: 'General', description: 'Access to all talks.', quantity: 150 },
      { name: 'Student Pass', description: 'Talks + workshops. Bring your college ID.', quantity: 100 },
      { name: 'VIP', description: 'Front-row seats and lunch with speakers.', quantity: 10 },
    ],
    maxRegistrations: 240,
    registrationEnd: daysFromNow(58, 23, 59),
    formFields,
    landingPage,
  });

  // ---------- Event 2: past event ----------
  const pastBase = {
    name: 'Intro to Git Workshop',
    description: 'A beginner friendly, hands-on workshop on Git and GitHub.',
    category: 'Workshop',
    startsAt: daysFromNow(-20, 14, 0),
    endsAt: daysFromNow(-20, 17, 0),
    mode: 'online',
    onlineLink: 'https://meet.example.com/git-workshop',
    venue: '',
    organizer: techfestBase.organizer,
    contact: techfestBase.contact,
  };
  const pastEvent = await Event.create({
    ...pastBase,
    organization: demo._id,
    slug: 'intro-to-git-workshop',
    status: 'published',
    publishedAt: daysFromNow(-35),
    ticketCategories: [{ name: 'General Admission', description: '', quantity: 50 }],
    formFields: DEFAULT_FORM_FIELDS,
    landingPage: buildDefaultLandingPage(pastBase),
  });

  // ---------- Event of the second organization ----------
  const artsBase = {
    name: 'Monsoon Art Exhibition',
    description: 'Paintings and photography by local artists inspired by the monsoon.',
    category: 'Exhibition',
    startsAt: daysFromNow(30, 11, 0),
    endsAt: daysFromNow(30, 19, 0),
    mode: 'offline',
    venue: 'City Art Gallery, MG Road',
    organizer: { name: 'City Arts Club', email: 'other@eventhive.com', phone: '+91 91234 56789' },
    contact: { email: 'other@eventhive.com', phone: '', website: '' },
  };
  await Event.create({
    ...artsBase,
    organization: other._id,
    slug: 'monsoon-art-exhibition',
    status: 'published',
    publishedAt: new Date(),
    ticketCategories: [{ name: 'Entry Pass', description: '', quantity: 200 }],
    formFields: DEFAULT_FORM_FIELDS,
    landingPage: buildDefaultLandingPage(artsBase),
  });

  // ---------- Sample registrations ----------
  const people = [
    'Aarav Sharma', 'Diya Patel', 'Vivaan Gupta', 'Isha Reddy', 'Arjun Nair', 'Meera Iyer', 'Kabir Singh',
    'Riya Das', 'Aditya Kulkarni', 'Sneha Joshi', 'Rohan Verma', 'Ananya Menon', 'Karan Malhotra',
    'Pooja Bhat', 'Nikhil Rao', 'Tanya Kapoor', 'Siddharth Jain', 'Neha Pillai', 'Varun Chopra', 'Kavya Shetty',
  ];
  const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
  const colleges = ['City Engineering College', 'National Institute of Technology', 'St. Joseph College'];

  const techfestRegistrations = people.map((name, i) => {
    const category = techfest.ticketCategories[i % 5 === 0 ? 2 : i % 2];
    const email = `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`;
    const phone = `+91 9${String(800000000 + i * 1234567).slice(0, 9)}`;
    const values = {
      fullName: name,
      email,
      phone,
      college: colleges[i % colleges.length],
      year: years[i % years.length],
      interests: i % 2 ? ['Web', 'Cloud'] : ['AI / ML'],
    };
    return {
      registrationId: generateRegistrationId(),
      event: techfest._id,
      organization: demo._id,
      ticketCategory: { categoryId: category._id, name: category.name },
      name,
      email,
      phone,
      answers: formFields
        .filter((f) => values[f.fieldId] !== undefined)
        .map((f) => ({ fieldId: f.fieldId, label: f.label, type: f.type, value: values[f.fieldId] })),
      emailSent: true,
      createdAt: new Date(Date.now() - (i % 12) * DAY - i * 3600 * 1000),
    };
  });

  const pastRegistrations = people.slice(0, 8).map((name, i) => {
    const email = `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`;
    const values = { fullName: name, email, phone: `+91 9${String(700000000 + i * 7654321).slice(0, 9)}` };
    return {
      registrationId: generateRegistrationId(),
      event: pastEvent._id,
      organization: demo._id,
      ticketCategory: { categoryId: pastEvent.ticketCategories[0]._id, name: pastEvent.ticketCategories[0].name },
      name,
      email,
      phone: values.phone,
      answers: DEFAULT_FORM_FIELDS.map((f) => ({ fieldId: f.fieldId, label: f.label, type: f.type, value: values[f.fieldId] })),
      emailSent: true,
      createdAt: daysFromNow(-25 - (i % 5)),
    };
  });

  await Registration.insertMany([...techfestRegistrations, ...pastRegistrations], { timestamps: false });

  // Keep the seat counters in sync with the registrations we inserted
  for (const event of [techfest, pastEvent]) {
    const fresh = await Event.findById(event._id);
    for (const category of fresh.ticketCategories) {
      category.sold = await Registration.countDocuments({ event: event._id, 'ticketCategory.categoryId': category._id });
    }
    fresh.registrationsCount = await Registration.countDocuments({ event: event._id });
    await fresh.save();
  }

  console.log(`Organization: demo@eventhive.com / ${DEMO_PASSWORD}`);
  console.log(`Organization: other@eventhive.com / ${DEMO_PASSWORD}`);
  console.log('Public page:  /event/techfest-2027');
  console.log('Seed complete.');
}

seed()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
