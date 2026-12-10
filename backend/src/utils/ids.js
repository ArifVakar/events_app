import crypto from 'node:crypto';

// No 0/O or 1/I so IDs are easy to read out at a check-in desk.
// 32 characters, so `byte % 32` gives every character the same chance.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const REGISTRATION_ID_PATTERN = /^REG-[A-Z2-9]{8}$/;

/** e.g. "REG-7KQ2M9XP" - random, so IDs cannot be guessed from each other. */
export function generateRegistrationId(length = 8) {
  const bytes = crypto.randomBytes(length);
  let id = '';
  for (const byte of bytes) id += ALPHABET[byte % ALPHABET.length];
  return `REG-${id}`;
}

export function shortId() {
  return crypto.randomUUID().slice(0, 8);
}
