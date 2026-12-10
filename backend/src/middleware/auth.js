import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import Admin from '../models/Admin.js';
import Organization from '../models/Organization.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const COOKIE_NAME = 'token';
const SESSION_DAYS = 7;

export function signToken(id, role) {
  return jwt.sign({ id: String(id), role }, env.jwtSecret, { expiresIn: `${SESSION_DAYS}d` });
}

// httpOnly: JavaScript in the browser cannot read the token, so an XSS bug cannot steal it.
function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd || env.cookieSameSite === 'none',
    sameSite: env.cookieSameSite,
  };
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

/**
 * requireAuth()                -> any logged-in user
 * requireAuth('org')           -> organizations only
 * requireAuth('admin')         -> platform admin only
 * Sets req.org or req.admin for the next handlers.
 */
export const requireAuth = (...allowedRoles) =>
  asyncHandler(async (req, _res, next) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) throw new AppError(401, 'Please log in to continue.');

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError(401, 'Your session has expired. Please log in again.');
    }

    if (allowedRoles.length && !allowedRoles.includes(payload.role)) {
      throw new AppError(403, 'You do not have access to this page.');
    }

    if (payload.role === 'admin') {
      const admin = await Admin.findById(payload.id);
      if (!admin) throw new AppError(401, 'Please log in to continue.');
      req.admin = admin;
    } else {
      // Looked up on every request so a deactivated organization is locked out immediately.
      const org = await Organization.findById(payload.id);
      if (!org) throw new AppError(401, 'Please log in to continue.');
      if (!org.isActive) throw new AppError(403, 'This organization has been deactivated. Contact the platform admin.');
      req.org = org;
    }

    req.role = payload.role;
    next();
  });
