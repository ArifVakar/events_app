/**
 * An error we expect and want to show to the user (wrong password, not found...).
 * `details` maps field names to messages so the frontend can highlight form inputs.
 */
export class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}
