import mongoose from 'mongoose';
import { passwordPlugin } from './passwordPlugin.js';

// Platform owner account. Kept in its own collection so an organization can never become an admin.
const adminSchema = new mongoose.Schema(
  {
    name: { type: String, default: 'Platform Admin' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

adminSchema.plugin(passwordPlugin);

export default mongoose.model('Admin', adminSchema);
