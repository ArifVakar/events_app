import { Router } from 'express';
import * as admin from '../controllers/admin.controller.js';
import * as auth from '../controllers/auth.controller.js';
import { getDashboard } from '../controllers/dashboard.controller.js';
import * as events from '../controllers/event.controller.js';
import * as participants from '../controllers/participant.controller.js';
import * as publicApi from '../controllers/public.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { loadOwnedEvent } from '../middleware/loadOwnedEvent.js';
import { authLimiter, registrationLimiter } from '../middleware/rateLimiters.js';
import { imageUrl, uploadImage, uploadRegistrationFiles } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import * as schemas from '../validators/schemas.js';

const router = Router();
const orgOnly = requireAuth('org');

/* ---------- Auth ---------- */
router.post('/auth/register', authLimiter, uploadImage.single('logo'), validate(schemas.registerOrgSchema), auth.registerOrganization);
router.post('/auth/login', authLimiter, validate(schemas.loginSchema), auth.login);
router.post('/auth/admin/login', authLimiter, validate(schemas.loginSchema), auth.adminLogin);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', requireAuth(), auth.me);

/* ---------- Image upload (logos, banners, speaker photos...) ---------- */
router.post('/uploads/image', requireAuth('org', 'admin'), uploadImage.single('image'), (req, res) => {
  if (!req.file) throw new AppError(400, 'Please choose an image.');
  res.status(201).json({ url: imageUrl(req.file.filename) });
});

/* ---------- Organization dashboard ---------- */
router.get('/dashboard', orgOnly, getDashboard);

/* ---------- Events (organization only; loadOwnedEvent enforces ownership) ---------- */
router.get('/events', orgOnly, events.listEvents);
router.post('/events', orgOnly, validate(schemas.eventDetailsSchema), events.createEvent);
router.get('/events/:id', orgOnly, loadOwnedEvent, events.getEvent);
router.put('/events/:id', orgOnly, loadOwnedEvent, validate(schemas.eventDetailsSchema), events.updateEvent);
router.delete('/events/:id', orgOnly, loadOwnedEvent, events.deleteEvent);
router.get('/events/:id/preview', orgOnly, loadOwnedEvent, events.getEventPreview);
router.put('/events/:id/landing-page', orgOnly, loadOwnedEvent, validate(schemas.landingPageSchema), events.updateLandingPage);
router.put('/events/:id/form', orgOnly, loadOwnedEvent, validate(schemas.formSchema), events.updateForm);
router.put('/events/:id/tickets', orgOnly, loadOwnedEvent, validate(schemas.ticketsSchema), events.updateTickets);
router.patch('/events/:id/status', orgOnly, loadOwnedEvent, validate(schemas.statusSchema), events.updateStatus);
router.get('/events/:id/stats', orgOnly, loadOwnedEvent, events.getEventStats);

/* ---------- Participants of one event ---------- */
const participantQuery = validate(schemas.registrationQuerySchema, 'query');
router.get('/events/:id/registrations', orgOnly, loadOwnedEvent, participantQuery, participants.listRegistrations);
router.get('/events/:id/registrations/export', orgOnly, loadOwnedEvent, participantQuery, participants.exportRegistrations);
router.get('/events/:id/registrations/:registrationId', orgOnly, loadOwnedEvent, participants.getRegistration);
router.get(
  '/events/:id/registrations/:registrationId/files/:fieldId',
  orgOnly,
  loadOwnedEvent,
  participants.downloadRegistrationFile
);

/* ---------- Public (no login) ---------- */
router.get('/public/events/:slug', publicApi.getPublicEvent);
router.post('/public/events/:slug/register', registrationLimiter, uploadRegistrationFiles, publicApi.registerForEvent);
router.get('/public/tickets/:registrationId', publicApi.getTicket);
router.get('/public/tickets/:registrationId/pdf', publicApi.getTicketPdf);

/* ---------- Platform admin ---------- */
const adminOnly = requireAuth('admin');
router.get('/admin/stats', adminOnly, admin.getPlatformStats);
router.get('/admin/organizations', adminOnly, admin.listOrganizations);
router.patch('/admin/organizations/:id/status', adminOnly, validate(schemas.orgStatusSchema), admin.setOrganizationStatus);
router.get('/admin/events', adminOnly, admin.listAllEvents);
router.patch('/admin/events/:id/takedown', adminOnly, validate(schemas.takedownSchema), admin.setEventTakedown);

export default router;
