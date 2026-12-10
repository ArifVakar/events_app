import mongoose from 'mongoose';
import { passwordPlugin } from './passwordPlugin.js';

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true, select: false }, // bcrypt hash, never returned by default
    logo: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 2000 },
    isActive: { type: Boolean, default: true }, // the platform admin can deactivate an organization
  },
  { timestamps: true }
);

organizationSchema.plugin(passwordPlugin);

export default mongoose.model('Organization', organizationSchema);
