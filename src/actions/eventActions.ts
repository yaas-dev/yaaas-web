'use server';

import { randomBytes } from 'crypto';
import { auth } from '@/auth';
import dbConnect from '@/lib/mongodb';
import EventPage from '@/models/EventPage';
import EventRSVP from '@/models/EventRSVP';
import NewsletterSubscriber from '@/models/NewsletterSubscriber';
import { syncBrevoContact } from '@/lib/brevo';
import { revalidatePath } from 'next/cache';

const DEFAULT_EVENT = {
  slug: 'mr-baker-x-caliendi-tastes-of-catharsis',
  title: 'Mr Baker x Caliendi: Tastes of Catharsis',
  eyebrow: 'YAAAS × CALIENDI PRESENT',
  subtitle: 'A hosted tasting experience, collectors’ preview and artist talk.',
  description: 'Join us for an intimate evening bringing together art, conversation and a hosted tasting experience.',
  date: '2026-12-05',
  time: 'Time to be confirmed',
  venue: 'Le Caliendi',
  location: 'Lomé, Togo',
  heroImage: '',
  ctaText: 'Confirm your attendance',
  confirmationMessage: 'Thank you. Your RSVP has been received. Our team will be in touch to confirm your attendance.',
  invitationOnly: true,
  published: false,
};

function cleanEvent(input: any) {
  const str = (v: unknown, max: number, fallback = '') => typeof v === 'string' ? v.trim().slice(0, max) : fallback;
  const slug = str(input?.slug, 100).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return {
    slug,
    title: str(input?.title, 180),
    eyebrow: str(input?.eyebrow, 120, 'YAAAS PRESENTS'),
    subtitle: str(input?.subtitle, 240),
    description: str(input?.description, 3000),
    date: str(input?.date, 10),
    time: str(input?.time, 120, 'Time to be confirmed'),
    venue: str(input?.venue, 180),
    location: str(input?.location, 180),
    heroImage: str(input?.heroImage, 1200),
    ctaText: str(input?.ctaText, 80, 'Confirm your attendance'),
    confirmationMessage: str(input?.confirmationMessage, 500, DEFAULT_EVENT.confirmationMessage),
    invitationOnly: input?.invitationOnly !== false,
    published: input?.published === true,
  };
}

export async function getAdminEvents() {
  const session = await auth();
  if (!session?.user) return [];
  await dbConnect();
  let events = await EventPage.find({}).sort({ date: 1 }).lean();
  if (events.length === 0) {
    const seeded = await EventPage.create(DEFAULT_EVENT);
    events = [seeded.toObject()];
  }
  return JSON.parse(JSON.stringify(events));
}

export async function saveEvent(input: any) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };
  const event = cleanEvent(input);
  if (!event.slug || !event.title || !/^\d{4}-\d{2}-\d{2}$/.test(event.date)) {
    return { success: false, error: 'Please provide a title, a valid page URL and an event date.' };
  }
  try {
    await dbConnect();
    const id = typeof input?._id === 'string' ? input._id : '';
    if (id) await EventPage.findByIdAndUpdate(id, event, { new: true, runValidators: true });
    else await EventPage.create(event);
    revalidatePath('/admin/events');
    revalidatePath('/rsvp/' + event.slug);
    return { success: true };
  } catch (error: any) {
    console.error('Event save failed:', error);
    return { success: false, error: error?.code === 11000 ? 'That RSVP page URL is already in use.' : 'Could not save this event.' };
  }
}

export async function getEventRSVPs(eventId: string) {
  const session = await auth();
  if (!session?.user) return [];
  await dbConnect();
  const rows = await EventRSVP.find({ eventId }).sort({ createdAt: -1 }).lean();
  return JSON.parse(JSON.stringify(rows));
}

export async function updateRSVPStatus(id: string, status: 'RECEIVED' | 'CONFIRMED' | 'DECLINED') {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };
  if (!['RECEIVED', 'CONFIRMED', 'DECLINED'].includes(status)) return { success: false, error: 'Invalid status' };
  await dbConnect();
  await EventRSVP.findByIdAndUpdate(id, { status });
  revalidatePath('/admin/events');
  return { success: true };
}

export async function submitEventRSVP(input: { slug?: string; fullName?: string; email?: string; phone?: string; guestCount?: number; newsletterOptIn?: boolean; website?: string }) {
  if (input.website) return { success: true, message: 'Thank you.' };
  const slug = String(input.slug || '').trim().toLowerCase();
  const fullName = String(input.fullName || '').trim().slice(0, 140);
  const email = String(input.email || '').trim().toLowerCase();
  const phone = String(input.phone || '').trim().slice(0, 50);
  const guestCount = Math.max(1, Math.min(10, Number(input.guestCount) || 1));
  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { success: false, error: 'Please enter your name and a valid email address.' };
  }

  try {
    await dbConnect();
    const event = await EventPage.findOne({ slug, published: true }).lean();
    if (!event) return { success: false, error: 'This RSVP page is no longer accepting registrations.' };
    await EventRSVP.findOneAndUpdate(
      { eventId: event._id, email },
      { $set: { fullName, phone, guestCount, newsletterOptIn: input.newsletterOptIn === true, status: 'RECEIVED' }, $setOnInsert: { eventId: event._id, eventSlug: slug } },
      { upsert: true, new: true, runValidators: true }
    );

    if (input.newsletterOptIn === true) {
      const firstName = fullName.split(/\s+/)[0] || '';
      let subscriber = await NewsletterSubscriber.findOne({ email });
      if (!subscriber) {
        subscriber = await NewsletterSubscriber.create({
          email, firstName, status: 'SUBSCRIBED', consent: true, consentedAt: new Date(),
          source: 'event_rsvp:' + slug, unsubscribeToken: randomBytes(24).toString('hex'),
        });
      } else if (subscriber.status !== 'SUBSCRIBED') {
        subscriber.firstName = firstName;
        subscriber.status = 'SUBSCRIBED';
        subscriber.consent = true;
        subscriber.consentedAt = new Date();
        subscriber.unsubscribedAt = undefined;
        subscriber.source = 'event_rsvp:' + slug;
        await subscriber.save();
      }
      try {
        const result = await syncBrevoContact({ email, firstName, status: 'SUBSCRIBED', allowResubscribe: true });
        await NewsletterSubscriber.updateOne({ _id: subscriber._id }, { $set: { brevoSyncStatus: result.configured ? 'SYNCED' : 'NOT_CONFIGURED', brevoSyncedAt: result.configured ? new Date() : undefined, brevoSyncError: '' } });
      } catch (error: any) {
        await NewsletterSubscriber.updateOne({ _id: subscriber._id }, { $set: { brevoSyncStatus: 'ERROR', brevoSyncError: String(error?.message || 'Brevo sync failed').slice(0, 500) } });
        console.error('Event RSVP newsletter sync failed:', error);
      }
    }

    revalidatePath('/admin/events');
    return { success: true, message: event.confirmationMessage || DEFAULT_EVENT.confirmationMessage };
  } catch (error: any) {
    if (error?.code === 11000) return { success: true, message: 'Your RSVP has already been received. Thank you.' };
    console.error('Event RSVP submission failed:', error);
    return { success: false, error: 'We could not process your RSVP just now. Please try again.' };
  }
}
