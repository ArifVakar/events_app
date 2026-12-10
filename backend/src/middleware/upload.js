import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

/*
 * Files are stored on the local disk:
 *   uploads/images   -> public images (logos, banners, speaker photos). Served as /uploads/images/...
 *   uploads/private  -> files participants attach to a registration form. NOT served publicly;
 *                       only the organization that owns the event can download them.
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_ROOT = path.join(__dirname, '../../uploads');
export const IMAGE_DIR = path.join(UPLOAD_ROOT, 'images');
export const PRIVATE_DIR = path.join(UPLOAD_ROOT, 'private');
fs.mkdirSync(IMAGE_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_DIR, { recursive: true });

const MB = 1024 * 1024;

// We choose the extension from the MIME type, never from the user's file name.
// SVG is not allowed because it can contain scripts.
const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const DOCUMENT_TYPES = {
  ...IMAGE_TYPES,
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

function randomName(extension) {
  return `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`;
}

function createUploader(directory, allowedTypes, errorMessage) {
  return multer({
    storage: multer.diskStorage({
      destination: directory,
      filename: (_req, file, cb) => cb(null, randomName(allowedTypes[file.mimetype])),
    }),
    limits: { fileSize: 5 * MB, files: 5 },
    fileFilter: (_req, file, cb) => {
      if (allowedTypes[file.mimetype]) cb(null, true);
      else cb(new AppError(400, errorMessage));
    },
  });
}

export const uploadImage = createUploader(IMAGE_DIR, IMAGE_TYPES, 'Only JPG, PNG, WEBP or GIF images are allowed.');
export const uploadRegistrationFiles = createUploader(
  PRIVATE_DIR,
  DOCUMENT_TYPES,
  'Only PDF, Word or image files can be uploaded.'
).any();

export const imageUrl = (filename) => `/uploads/images/${filename}`;

/** Deletes files from a request that failed, so they don't pile up on disk. */
export function removeRequestFiles(req) {
  const files = [req.file, ...(Array.isArray(req.files) ? req.files : [])].filter(Boolean);
  for (const file of files) fs.promises.unlink(file.path).catch(() => {});
}

/** Deletes the private files attached to some registrations (used when an event is deleted). */
export function removeRegistrationFiles(registrations) {
  for (const registration of registrations) {
    for (const answer of registration.answers) {
      if (answer.type === 'file' && answer.value?.filename) {
        fs.promises.unlink(path.join(PRIVATE_DIR, path.basename(answer.value.filename))).catch(() => {});
      }
    }
  }
}
