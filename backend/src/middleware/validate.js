import { AppError } from '../utils/AppError.js';

/**
 * Validates req.body (or req.query) against a Zod schema.
 * On success the parsed data REPLACES the original, so unknown keys are dropped
 * and handlers only ever see clean, typed values.
 */
export const validate =
  (schema, source = 'body') =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!details[key]) details[key] = issue.message;
      }
      return next(new AppError(400, 'Please fix the highlighted fields.', details));
    }
    req[source] = result.data;
    next();
  };
