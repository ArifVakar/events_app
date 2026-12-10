import mongoose from 'mongoose';

const { Schema } = mongoose;

// One answer to one form field. The label and type are copied at registration time,
// so old registrations still read correctly if the organizer edits the form later.
const answerSchema = new Schema(
  {
    fieldId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true },
    value: { type: Schema.Types.Mixed }, // string, number, string[] or file info
  },
  { _id: false }
);

const registrationSchema = new Schema(
  {
    registrationId: { type: String, required: true, unique: true }, // e.g. REG-7KQ2M9XP
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    // Copied from the event so "all registrations of this organization" is one simple query
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    ticketCategory: {
      categoryId: { type: Schema.Types.ObjectId, required: true },
      name: { type: String, required: true },
    },
    // Copied out of the answers for fast search, sorting and emails
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    answers: { type: [answerSchema], default: [] },
    emailSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One registration per email per event (also protects against double-clicks)
registrationSchema.index({ event: 1, email: 1 }, { unique: true });
registrationSchema.index({ event: 1, createdAt: -1 });

export default mongoose.model('Registration', registrationSchema);
