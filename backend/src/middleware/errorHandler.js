import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { removeRequestFiles } from './upload.js';

export function notFound(req, _res, next) {
  next(new AppError(404, `Not found: ${req.method} ${req.originalUrl}`));
}

// Every error ends up here and is sent back as { message, details? }.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  removeRequestFiles(req);

  let status = err.statusCode || 500;
  let message = err.message;
  let details = err.details;

  if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 5 MB).' : err.message;
  } else if (err.name === 'CastError') {
    status = 404;
    message = 'Not found.';
  } else if (err.code === 11000) {
    // MongoDB unique index violation
    status = 409;
    const field = Object.keys(err.keyValue || {}).pop();
    message = field === 'email' ? 'This email is already registered.' : 'This value is already taken.';
    if (field) details = { [field]: message };
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Please fix the highlighted fields.';
    details = Object.fromEntries(Object.entries(err.errors).map(([key, value]) => [key, value.message]));
  }

  if (status >= 500) {
    console.error(err);
    if (env.isProd) message = 'Something went wrong. Please try again.';
  }

  res.status(status).json({ message, ...(details && { details }) });
}
