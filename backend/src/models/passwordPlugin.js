import bcrypt from 'bcryptjs';

/**
 * Shared by Organization and Admin:
 * - hashes the password with bcrypt before saving (we never store plain text)
 * - adds comparePassword()
 * - removes the hash whenever the document is sent as JSON
 */
export function passwordPlugin(schema) {
  schema.pre('save', async function hashPassword() {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 12);
  });

  schema.methods.comparePassword = function comparePassword(candidate) {
    return bcrypt.compare(candidate, this.password);
  };

  schema.set('toJSON', {
    transform: (_doc, ret) => {
      delete ret.password;
      delete ret.__v;
      return ret;
    },
  });
}
