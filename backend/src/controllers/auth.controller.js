import Admin from '../models/Admin.js';
import Organization from '../models/Organization.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../middleware/auth.js';
import { imageUrl } from '../middleware/upload.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// POST /api/auth/register  (multipart form: fields + optional "logo" image)
export const registerOrganization = asyncHandler(async (req, res) => {
  const { name, email, phone, password, description } = req.body;

  if (await Organization.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists.', { email: 'This email is already registered.' });
  }

  const org = await Organization.create({
    name,
    email,
    phone,
    password, // hashed by the model before saving
    description,
    logo: req.file ? imageUrl(req.file.filename) : '',
  });

  setAuthCookie(res, signToken(org._id, 'org'));
  res.status(201).json({ user: org, role: 'org' });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const org = await Organization.findOne({ email }).select('+password');

  // Same message for "no such email" and "wrong password" so attackers can't discover accounts.
  if (!org || !(await org.comparePassword(password))) {
    throw new AppError(401, 'Invalid email or password.');
  }
  if (!org.isActive) {
    throw new AppError(403, 'This organization has been deactivated. Contact the platform admin.');
  }

  setAuthCookie(res, signToken(org._id, 'org'));
  res.json({ user: org, role: 'org' });
});

// POST /api/auth/admin/login
export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email }).select('+password');
  if (!admin || !(await admin.comparePassword(password))) {
    throw new AppError(401, 'Invalid email or password.');
  }

  setAuthCookie(res, signToken(admin._id, 'admin'));
  res.json({ user: admin, role: 'admin' });
});

// POST /api/auth/logout
export const logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out.' });
};

// GET /api/auth/me - who is logged in (used when the React app loads)
export const me = (req, res) => {
  res.json({ user: req.org || req.admin, role: req.role });
};
