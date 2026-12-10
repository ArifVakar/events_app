# EventHive - Event Management & Registration Platform

Organizations sign up, create events, build a landing page for each event without code, design their own registration form, set ticket categories with seat limits, publish a public link, and manage participants from a dashboard. All registrations are free.

**Stack:** MongoDB, Express, React (Vite) and Node.js (MERN).

---

## Contents
1. [Tech stack and why](#1-tech-stack-and-why)
2. [Run it locally](#2-run-it-locally)
3. [Test credentials](#3-test-credentials)
4. [Database schema](#4-database-schema)
5. [Features completed](#5-features-completed)
6. [Skipped features and known issues](#6-skipped-features-and-known-issues)
7. [Assumptions](#7-assumptions)
8. [API overview](#8-api-overview)
9. [Project structure](#9-project-structure)
10. [Deployment](#10-deployment)

---

## 1. Tech stack and why

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite | Fast dev server, simple build, component model fits the builder UIs |
| Styling | Tailwind CSS (+ container queries plugin) | Quick responsive UI; container queries make the builder's **mobile preview** show the real mobile layout |
| Drag & drop | @dnd-kit | Accessible (mouse, touch and keyboard) drag-and-drop for sections and form fields |
| Charts | Recharts | Registrations-over-time chart |
| Backend | Node.js + Express 4 | Simple, well known, easy to explain |
| Database | **MongoDB + Mongoose** | See below |
| Validation | Zod (server) + a shared validation file (client and server) | One set of rules, clear error messages per field |
| Auth | JWT in an **httpOnly cookie** + bcrypt | The token can't be read by JavaScript, so an XSS bug can't steal it; passwords are hashed |
| Files | Multer, local disk (`backend/uploads`) | No external account needed; easy to switch to S3/Cloudinary later |
| Email | Nodemailer (any SMTP) | Works with Gmail, Mailtrap, Resend or SendGrid SMTP. With no SMTP set, emails are printed to the console |
| Tickets | PDFKit + qrcode | PDF ticket with a QR code (attached to the email and downloadable) |

**Why MongoDB?** The data is document-shaped. Every event has its own landing page layout (a list of different section types), its own form fields and its own ticket categories. These are always loaded together with the event, so they are **embedded in the event document** (one read, no joins). Registrations can grow without limit, so they live in **their own collection**, with indexes for search and filters. Each organizer's form is different, so each registration stores its answers as a flexible list. A SQL database would need extra tables or JSON columns for the same result.

---

## 2. Run it locally

**Requirements:** Node.js 18+ and MongoDB (local install or a free MongoDB Atlas cluster).

```bash
# 1. Backend
cd backend
cp .env.example .env        # then set MONGO_URI and a long random JWT_SECRET
npm install
npm run seed                # optional but recommended: demo accounts + sample event
npm run dev                 # API on http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

Open **http://localhost:5173**. In development, Vite forwards `/api` and `/uploads` to the API (see `frontend/vite.config.js`), so no frontend `.env` is needed.

Generate a JWT secret with:
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

**Email:** leave `SMTP_HOST` empty and confirmation emails are printed in the backend terminal. To send real emails, fill in the `SMTP_*` values, for example from a free Mailtrap sandbox.

**Tests:** `cd backend && npm test` runs unit tests (Node's built-in test runner) for form validation, seat counting and registration state, CSV escaping, slugs and registration IDs.

---

## 3. Test credentials

Created by `npm run seed`:

| Role | Email | Password | Login page |
|---|---|---|---|
| Organization (demo data) | `demo@eventhive.com` | `Demo@1234` | `/login` |
| Second organization (to test data isolation) | `other@eventhive.com` | `Demo@1234` | `/login` |
| Platform admin | `admin@eventhive.com` | `Admin@12345` | `/admin/login` |

Sample public page: **`/event/techfest-2027`**

---

## 4. Database schema

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : creates
    EVENT ||--o{ REGISTRATION : receives
    ORGANIZATION ||--o{ REGISTRATION : "owns (copied for fast queries)"
    EVENT ||--|{ TICKET_CATEGORY : "embeds"
    EVENT ||--|{ FORM_FIELD : "embeds"
    EVENT ||--|| LANDING_PAGE : "embeds"
    LANDING_PAGE ||--o{ SECTION : "embeds (ordered)"
    REGISTRATION ||--o{ ANSWER : "embeds"

    ORGANIZATION {
        ObjectId _id
        string name
        string email UK
        string phone
        string password "bcrypt hash"
        string logo
        string description
        bool isActive
    }
    ADMIN {
        ObjectId _id
        string email UK
        string password "bcrypt hash"
    }
    EVENT {
        ObjectId _id
        ObjectId organization FK
        string name
        string slug UK "public URL"
        string description
        string category
        date startsAt
        date endsAt
        string mode "offline | online"
        string venue
        string onlineLink
        object organizer "name, email, phone"
        object contact "email, phone, website"
        string banner
        string logo
        string[] gallery
        string promoVideoUrl
        string status "draft | published | cancelled"
        bool registrationsClosed
        date registrationStart
        date registrationEnd
        number maxRegistrations "null = no extra limit"
        number registrationsCount
        bool takenDown
        string takedownReason
    }
    TICKET_CATEGORY {
        ObjectId _id
        string name
        string description
        number quantity
        number sold
    }
    FORM_FIELD {
        string fieldId
        string label
        string type "text, textarea, email, phone, number, select, radio, checkbox, date, file"
        bool required
        bool locked
        string[] options
        object validation "minLength, maxLength, min, max, maxFileSizeMB"
    }
    LANDING_PAGE {
        string template "classic | modern | minimal"
        object theme "colors, fonts, button style"
        string heroHeading
        string heroSubheading
        string heroImage
        string ctaText
    }
    SECTION {
        string sectionId
        string type "about, highlights, schedule, speakers, sponsors, venue, faqs, contact, gallery, custom"
        string title
        bool visible
        mixed data "shape depends on type"
    }
    REGISTRATION {
        ObjectId _id
        string registrationId UK "REG-XXXXXXXX"
        ObjectId event FK
        ObjectId organization FK
        object ticketCategory "categoryId + name"
        string name
        string email
        string phone
        bool emailSent
        date createdAt
    }
    ANSWER {
        string fieldId
        string label "copied at registration time"
        string type
        mixed value
    }
```

**Indexes:** `Event.slug` (unique), `Event.organization + startsAt`, `Registration.registrationId` (unique), `Registration.event + email` (**unique**: one registration per email per event), `Registration.event + createdAt`, `Registration.organization`.

**Design notes:**
- **No overselling.** Taking a seat is one atomic MongoDB update (`findOneAndUpdate` with `$inc`). Its filter only matches while `sold < quantity` and the event total is below `maxRegistrations`, so two people can never get the last seat. Tested: three people racing for a one-seat ticket gives exactly one success. See `backend/src/services/seats.js`.
- **Answers keep their labels.** Each answer copies its field's label and type. If the organizer later renames or removes a field, old registrations and CSV exports still read correctly.
- **Name, email and phone are copied out of the answers** into their own registration fields, so search, sorting and emails are fast and simple.

---

## 5. Features completed

### Core modules (1-9)
| # | Module | What's in it |
|---|---|---|
| 1 | Org registration & auth | Sign-up (name, email, phone, password, logo, description), login and logout. Passwords hashed with bcrypt; JWT in an httpOnly cookie. **Each org only sees its own data, enforced on the server:** every event route loads the event with `{ _id, organization: loggedInOrg }` (`middleware/loadOwnedEvent.js`), so another org's id returns 404. |
| 2 | Org dashboard | Total, active and registration counts; upcoming and past events; recent registrations; "Create event" button. |
| 3 | Event creation | 4-step wizard: basics → date & venue (offline/online) → organizer & contact → media (banner, logo, **multiple images**, **promo video link**). |
| 4 | Landing page builder | **3 templates** (Classic, Modern, Minimal); hero heading, subheading, button text and image; sections for About, Highlights, Schedule, Speakers, Sponsors, Venue, FAQs, Contact, Gallery and Custom. Add, remove, hide or show sections; reorder with **drag-and-drop** or up/down buttons. Colors (with presets), heading and body fonts, and button style can all be changed. **Live preview** with a desktop/mobile toggle, plus a full-screen preview before publishing. |
| 5 | Form builder | Add or remove fields, quick-add presets (college, course, year, company, designation, age, gender, address...), required/optional, 10 field types including **file upload**, custom options, **custom rules** (min/max length, number range, max file size), live preview with "Test validation". Validation runs in the browser and again on the server. |
| 6 | Tickets & capacity | Many categories with a quantity each, an optional event-wide limit, registration open/close dates, seats left shown on the public page, and **automatic closing** when seats run out or the end date passes. |
| 7 | Publishing | Readable unique URL (`/event/techfest-2027`; `-2`, `-3` added if taken). Public page needs no login. Publish/unpublish, close/reopen registrations. |
| 8 | Participant registration | All fields saved, unique random registration ID, ticket category stored, confirmation page, confirmation email with the **PDF ticket attached**, **QR ticket** page and PDF download. |
| 9 | Event management | Stats (total, per category, seats left, **registrations-over-time chart**), participant list with full details, search (name/email/phone/ID), filters (ticket category, date range), pagination, **CSV export**, plus edit details, landing page, form and tickets, close registrations, publish/unpublish, cancel and delete. |

### Bonus
- **Admin panel** (separate login): platform stats, all organizations (activate/deactivate; deactivated orgs are locked out and their pages hidden), all events (take down with a reason, or restore).
- QR code tickets (PDF + page), drag-and-drop builder, 3 templates, chart, file-upload fields, custom validation rules, multiple event images and video link, unit tests.

### UI/UX
Responsive layout (sidebar on desktop, drawer on mobile, scrolling tables); loading, empty and error states on every page; field-level error messages from both client and server; a setup checklist on the event overview; a warning before leaving the builder with unsaved changes.

### Security
bcrypt hashing; httpOnly cookie; server-side ownership checks; Zod validation on every input (unknown keys removed); `express-mongo-sanitize` against NoSQL injection; Helmet security headers and CSP; rate limits on login, sign-up and public registration; uploads limited by MIME type and size (no SVG); participant files kept in a **private** folder and only downloadable by the owning org; CSV formula-injection protection; secrets only in `.env` (`.env.example` provided).

---

## 6. Skipped features and known issues
- **Images are stored on the local disk.** On free hosts like Render the disk is temporary, so uploads can disappear on redeploy. For production, swap `middleware/upload.js` for Cloudinary or S3.
- **No "forgot password" or email verification**, since neither is in the requirements.
- **Participants can't cancel their own registration.** The organizer can still manage the list.
- **The PDF ticket uses a built-in font**, so names in non-Latin scripts may not show correctly in the PDF (the web ticket is fine).
- **No QR check-in scanner.** The QR code holds the registration ID, which staff can search in the participants list.
- The form validation file is shared by copying it: `backend/src/utils/formValidation.js` → `frontend/src/lib/formValidation.js` (run `npm run sync:validation` in `/frontend`).

## 7. Assumptions
- **One event is one day:** a date plus a start and an end time.
- **Default closing time:** with no registration end date set, registrations close when the event starts.
- **The URL doesn't change on rename:** the slug comes from the first name, so shared links keep working if the event is renamed later.
- **Defaults for new events:** a "General Admission" ticket (100 seats), a form with Full Name, Email and Phone, and a landing page with About, Venue and Contact. The organizer can change all of these.
- **Full Name and Email can't be removed from the form** (they are needed for the record and the email). Phone can be removed.
- **One registration per email per event.**
- **The online meeting link is private:** it is only sent in the confirmation email, never shown on the public page.
- **Cancelled events stay visible:** the page shows a "cancelled" notice (if the event was ever published) and registrations stop.
- **Empty sections are hidden from visitors** and shown as placeholders in the preview.
- **Admin accounts can't be created from the UI:** the admin is created by the seed script from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## 8. API overview

| Method | Endpoint | Who |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` · `/api/auth/admin/login` · `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Logged in |
| POST | `/api/uploads/image` | Org / admin |
| GET | `/api/dashboard` | Org |
| GET, POST | `/api/events` | Org |
| GET, PUT, DELETE | `/api/events/:id` | Owner org |
| GET | `/api/events/:id/preview` · `/api/events/:id/stats` | Owner org |
| PUT | `/api/events/:id/landing-page` · `/api/events/:id/form` · `/api/events/:id/tickets` | Owner org |
| PATCH | `/api/events/:id/status` (`publish`, `unpublish`, `close-registrations`, `open-registrations`, `cancel`) | Owner org |
| GET | `/api/events/:id/registrations` (`search`, `category`, `from`, `to`, `page`) · `/export` · `/:registrationId` · `/:registrationId/files/:fieldId` | Owner org |
| GET | `/api/public/events/:slug` | Public |
| POST | `/api/public/events/:slug/register` (multipart) | Public |
| GET | `/api/public/tickets/:registrationId` · `/pdf` | Public |
| GET, PATCH | `/api/admin/stats` · `/organizations` · `/organizations/:id/status` · `/events` · `/events/:id/takedown` | Admin |

Errors always look like `{ "message": "...", "details": { "field": "message" } }`.

## 9. Project structure

```
backend/
  src/
    config/        env + database connection
    models/        Organization, Admin, Event, Registration
    middleware/    auth, loadOwnedEvent (access control), upload, validate, rate limits, errors
    validators/    Zod schemas for every request body
    controllers/   auth, event, participant, public, dashboard, admin
    services/      seats (atomic booking), mailer, confirmation email, PDF ticket
    utils/         formValidation (shared), registrationState, csv, slug, ids...
    routes/        all routes in one readable file
    seed.js        demo data
  tests/           unit tests (node --test)
frontend/
  src/
    api/           axios client
    context/       AuthContext
    components/
      ui/          form controls, modal, feedback (loader, empty, error), image upload
      layout/      dashboard layout, protected route
      landing/     LandingPage renderer (public page + previews), sections, registration panel
      builder/     drag-and-drop list, section editor, field editor
      forms/       DynamicForm (renders any organizer form)
      events/      event wizard, badges
    pages/         auth, dashboard, event/* (tabs), public, admin
    lib/           constants, formatting, shared validation, helpers
```

## 10. Deployment

**Option A - one service (easiest; works on Render or Railway).** The API serves the built React app, so everything is on one domain and the cookie works with `COOKIE_SAMESITE=lax`.
- Root directory: repository root
- Build command: `npm run build`
- Start command: `npm start`
- Environment: values from `backend/.env.example`, with `NODE_ENV=production`, a MongoDB Atlas `MONGO_URI`, and `CLIENT_URL` set to the service URL. Run `npm run seed` once (for example from the Render shell) to create the admin and demo accounts.

**Option B - separate frontend (Vercel/Netlify) and API (Render).** Set `VITE_API_URL` on the frontend. On the API, set `CLIENT_URL` to the frontend URL and `COOKIE_SAMESITE=none`; the cookie then needs HTTPS. Add an SPA rewrite on the frontend host (all paths → `/index.html`).
