import mongoose, { Schema } from 'mongoose';

const EventPageSchema = new Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 100 },
  title: { type: String, required: true, maxlength: 180 },
  eyebrow: { type: String, default: 'YAAAS PRESENTS', maxlength: 120 },
  subtitle: { type: String, default: '', maxlength: 240 },
  description: { type: String, default: '', maxlength: 3000 },
  date: { type: String, required: true },
  time: { type: String, default: 'Time to be confirmed', maxlength: 120 },
  venue: { type: String, default: '', maxlength: 180 },
  location: { type: String, default: '', maxlength: 180 },
  heroImage: { type: String, default: '', maxlength: 1200 },
  ctaText: { type: String, default: 'Confirm your attendance', maxlength: 80 },
  confirmationMessage: { type: String, default: 'Thank you. Your RSVP has been received. Our team will be in touch to confirm your attendance.', maxlength: 500 },
  invitationOnly: { type: Boolean, default: true },
  capacity: { type: Number, default: 0, min: 0 }, // 0 means unlimited
  reservedSeats: { type: Number, default: 0, min: 0 },
  published: { type: Boolean, default: false, index: true },
}, { timestamps: true });

export default mongoose.models.EventPage || mongoose.model('EventPage', EventPageSchema);
