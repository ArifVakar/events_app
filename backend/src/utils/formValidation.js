/**
 * Validation rules for the dynamic registration form.
 *
 * The SAME file is used on both sides:
 *   backend/src/utils/formValidation.js -> server-side validation (the source of truth)
 *   frontend/src/lib/formValidation.js  -> instant feedback in the browser
 * Edit the backend copy, then run `npm run sync:validation` inside /frontend.
 *
 * It has no imports so it can run in Node and in the browser.
 */

export const FIELD_TYPES = ['text', 'textarea', 'email', 'phone', 'number', 'select', 'radio', 'checkbox', 'date', 'file'];
export const OPTION_TYPES = ['select', 'radio', 'checkbox'];

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Optional leading "+", then digits, spaces, dashes or brackets. The digit count is checked separately.
export const PHONE_REGEX = /^\+?[\d\s\-()]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const DEFAULT_MAX_LENGTH = { text: 200, textarea: 2000 };
export const DEFAULT_MAX_FILE_MB = 5;

export function isEmptyValue(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

export function isValidEmail(value) {
  return typeof value === 'string' && value.length <= 254 && EMAIL_REGEX.test(value.trim());
}

export function isValidPhone(value) {
  if (typeof value !== 'string' || !PHONE_REGEX.test(value.trim())) return false;
  const digits = value.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15;
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects impossible dates such as 2027-02-31
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Returns an error message for one field, or null when the value is valid. */
export function validateFieldValue(field, value) {
  const label = field.label || 'This field';
  const rules = field.validation || {};

  if (isEmptyValue(value)) return field.required ? `${label} is required.` : null;

  switch (field.type) {
    case 'text':
    case 'textarea': {
      if (typeof value !== 'string') return `${label} must be text.`;
      const length = value.trim().length;
      const maxLength = rules.maxLength ?? DEFAULT_MAX_LENGTH[field.type];
      if (rules.minLength != null && length < rules.minLength) {
        return `${label} must be at least ${rules.minLength} characters.`;
      }
      if (length > maxLength) return `${label} must be at most ${maxLength} characters.`;
      return null;
    }
    case 'email':
      return isValidEmail(value) ? null : 'Please enter a valid email address.';
    case 'phone':
      return isValidPhone(value) ? null : 'Please enter a valid phone number (7-15 digits).';
    case 'number': {
      const num = typeof value === 'number' ? value : Number(String(value).trim());
      if (!Number.isFinite(num)) return `${label} must be a number.`;
      if (rules.min != null && num < rules.min) return `${label} must be at least ${rules.min}.`;
      if (rules.max != null && num > rules.max) return `${label} must be at most ${rules.max}.`;
      return null;
    }
    case 'date':
      return isValidDateString(value) ? null : 'Please enter a valid date.';
    case 'select':
    case 'radio':
      return typeof value === 'string' && (field.options || []).includes(value)
        ? null
        : `Please choose a valid option for ${label}.`;
    case 'checkbox':
      return Array.isArray(value) && value.every((v) => typeof v === 'string' && (field.options || []).includes(v))
        ? null
        : `Please choose valid options for ${label}.`;
    case 'file': {
      // Browser: a File object. Server: the uploaded file info. Both have a size in bytes.
      const maxMb = rules.maxFileSizeMB ?? DEFAULT_MAX_FILE_MB;
      if (typeof value.size === 'number' && value.size > maxMb * 1024 * 1024) {
        return `${label} must be smaller than ${maxMb} MB.`;
      }
      return null;
    }
    default:
      return `${label} has an unsupported field type.`;
  }
}

/** Cleans a value that already passed validation (trim text, numbers as numbers, lowercase email...). */
export function normalizeFieldValue(field, value) {
  switch (field.type) {
    case 'number':
      return typeof value === 'number' ? value : Number(String(value).trim());
    case 'email':
      return value.trim().toLowerCase();
    case 'checkbox':
      return [...new Set(value)];
    case 'file':
      return value;
    default:
      return typeof value === 'string' ? value.trim() : value;
  }
}

/**
 * Validates every answer against the event's form fields.
 * Unknown keys in `answers` are ignored, so a visitor cannot inject extra data.
 */
export function validateAnswers(fields, answers = {}) {
  const errors = {};
  const values = {};

  for (const field of fields) {
    const value = Object.hasOwn(answers, field.fieldId) ? answers[field.fieldId] : undefined;
    const error = validateFieldValue(field, value);
    if (error) errors[field.fieldId] = error;
    else if (!isEmptyValue(value)) values[field.fieldId] = normalizeFieldValue(field, value);
  }

  return { isValid: Object.keys(errors).length === 0, errors, values };
}
