import rateLimit from 'express-rate-limit';

const limiter = (limit, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
  });

// Slows down password guessing
export const authLimiter = limiter(30, 'Too many attempts. Please try again in 15 minutes.');
// Stops one visitor from filling an event with fake registrations
export const registrationLimiter = limiter(20, 'Too many registrations from this device. Please try again later.');
