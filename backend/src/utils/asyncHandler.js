// Express 4 does not catch errors thrown in async handlers; this passes them to the error middleware.
export const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
