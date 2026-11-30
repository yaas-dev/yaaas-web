import mongoose, { Schema } from 'mongoose';

const EventRSVPSchema = new Schema({
  eventId: { type: Schema.Types.ObjectId, ref: 'EventPage', required: true, index: true },
  eventSlug: { type: String, required: true, index: true },
  fullName: { type: String, required: true, trim: true, maxlength: 140 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  phone: { type: String, default: '', trim: true, maxlength: 50 },
  guestCount: { type: Number, default: 1, min: 1, max: 10 },
  newsletterOptIn: { type: Boolean, default: false },
  status: { type: String, enum: ['RECEIVED', 'CONFIRMED', 'DECLINED'], default: 'RECEIVED', index: true },
}, { timestamps: true });

EventRSVPSchema.index({ eventId: 1, email: 1 }, { unique: true });

export default mongoose.models.EventRSVP || mongoose.model('EventRSVP', EventRSVPSchema);
