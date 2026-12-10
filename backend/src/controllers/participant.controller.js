import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { PRIVATE_DIR } from '../middleware/upload.js';
import Registration from '../models/Registration.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toCsv } from '../utils/csv.js';
import { escapeRegex, formatDateTimeForCsv } from '../utils/format.js';

// All handlers here run after loadOwnedEvent, so req.event always belongs to the logged-in organization.

/** Builds the MongoDB filter for search + ticket category + date range. */
function buildFilter(event, { search, category, from, to }) {
  const filter = { event: event._id };

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }, { registrationId: pattern }];
  }
  if (category) filter['ticketCategory.categoryId'] = category;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) filter.createdAt.$lte = to;
  }
  return filter;
}

// GET /api/events/:id/registrations?search=&category=&from=&to=&page=&limit=
export const listRegistrations = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const filter = buildFilter(req.event, req.query);

  const [registrations, total] = await Promise.all([
    Registration.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('registrationId name email phone ticketCategory createdAt'),
    Registration.countDocuments(filter),
  ]);

  res.json({ registrations, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// GET /api/events/:id/registrations/:registrationId - one participant with every answer
export const getRegistration = asyncHandler(async (req, res) => {
  const registration = await Registration.findOne({ event: req.event._id, registrationId: req.params.registrationId });
  if (!registration) throw new AppError(404, 'Registration not found.');
  res.json({ registration });
});

// GET /api/events/:id/registrations/export - CSV file (same filters as the list)
export const exportRegistrations = asyncHandler(async (req, res) => {
  const event = req.event;
  const registrations = await Registration.find(buildFilter(event, req.query)).sort({ createdAt: 1 }).lean();

  // One column per form field: current fields first, then fields that were removed later but still have answers.
  const columns = new Map(event.formFields.map((field) => [field.fieldId, field.label]));
  for (const registration of registrations) {
    for (const answer of registration.answers) {
      if (!columns.has(answer.fieldId)) columns.set(answer.fieldId, answer.label);
    }
  }
  const fieldIds = [...columns.keys()];

  const headers = ['Registration ID', 'Ticket Category', 'Registered At', ...columns.values()];
  const rows = registrations.map((registration) => {
    const answers = Object.fromEntries(
      registration.answers.map((a) => [a.fieldId, a.type === 'file' ? a.value?.originalName : a.value])
    );
    return [
      registration.registrationId,
      registration.ticketCategory.name,
      formatDateTimeForCsv(registration.createdAt, env.timezone),
      ...fieldIds.map((id) => answers[id]),
    ];
  });

  const filename = `${event.slug}-participants.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  // "﻿" (BOM) makes Excel open the file as UTF-8
  res.send(`﻿${toCsv(headers, rows)}`);
});

// GET /api/events/:id/registrations/:registrationId/files/:fieldId - download an uploaded file
export const downloadRegistrationFile = asyncHandler(async (req, res) => {
  const registration = await Registration.findOne({ event: req.event._id, registrationId: req.params.registrationId });
  const answer = registration?.answers.find((a) => a.fieldId === req.params.fieldId && a.type === 'file');
  if (!answer?.value?.filename) throw new AppError(404, 'File not found.');

  // basename() blocks "../" tricks - we only ever read from the private uploads folder
  const filePath = path.join(PRIVATE_DIR, path.basename(answer.value.filename));
  if (!fs.existsSync(filePath)) throw new AppError(404, 'File not found.');

  res.download(filePath, answer.value.originalName);
});
