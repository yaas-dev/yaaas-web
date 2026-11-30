import { notFound } from 'next/navigation';
import Image from 'next/image';
import dbConnect from '@/lib/mongodb';
import EventPage from '@/models/EventPage';
import RSVPForm from '@/components/events/RSVPForm';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await dbConnect();
  const event = await EventPage.findOne({ slug, published: true }).lean() as any;
  const title = event ? event.title + ' | YAAAS' : 'Event RSVP | YAAAS';
  const description = event?.subtitle || event?.description || 'Reserve your place at a YAAAS event.';
  const socialImage = event?.heroImage ? [{ url: event.heroImage, alt: event.title || 'YAAAS event' }] : undefined;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      type: 'website',
      title,
      description,
      ...(socialImage ? { images: socialImage } : {}),
    },
    twitter: {
      card: socialImage ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(socialImage ? { images: socialImage.map((image) => image.url) } : {}),
    },
  };
}

export default async function RSVPPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await dbConnect();
  const event = await EventPage.findOne({ slug, published: true }).lean() as any;
  if (!event) notFound();
  const dateLabel = new Date(event.date + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  return <main className="min-h-screen bg-[#080808] text-white">
    <div className="max-w-6xl mx-auto px-5 py-8 md:px-10 md:py-12">
      <header className="flex items-center justify-between mb-10"><a href="https://yaaas.co" className="text-xl font-semibold tracking-[0.28em] text-white">YAAAS</a><span className="text-[9px] uppercase tracking-[0.25em] text-white/40">Events & Experiences</span></header>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_0.9fr] gap-10 lg:gap-16 items-start">
        <div className="flex flex-col gap-7">
          {event.heroImage ? <div className="relative w-full aspect-[4/5] bg-black"><Image src={event.heroImage} alt={event.title} fill priority sizes="(max-width: 1024px) 100vw, 55vw" className="object-contain"/></div> : <div className="aspect-[4/5] bg-[#151515] border border-white/10 flex flex-col justify-center items-center text-center p-8"><p className="text-[10px] uppercase tracking-[0.3em] text-[#B59431]">{event.eyebrow}</p><h1 className="font-serif text-5xl md:text-7xl uppercase leading-[0.95] mt-8">{event.title}</h1><p className="text-sm text-white/60 mt-8">{event.subtitle}</p></div>}
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/35">Event by the Yaa Asantewaa Agency</p>
        </div>
        <section className="lg:sticky lg:top-10 flex flex-col gap-7 py-2">
          <div><p className="text-[10px] uppercase tracking-[0.25em] text-[#B59431] mb-4">{event.eyebrow}</p><h2 className="font-serif text-3xl md:text-5xl leading-tight">{event.title}</h2><p className="text-sm md:text-base text-white/60 mt-5 leading-relaxed">{event.subtitle}</p>{event.description && <p className="text-sm text-white/55 mt-4 leading-relaxed">{event.description}</p>}</div>
          <div className="border-y border-white/15 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"><div><p className="text-white/35 uppercase tracking-widest mb-2">Date & time</p><p>{dateLabel}</p><p className="text-white/65 mt-1">{event.time}</p></div><div><p className="text-white/35 uppercase tracking-widest mb-2">Location</p><p>{event.venue}</p><p className="text-white/65 mt-1">{event.location}</p></div></div>
          {event.capacity > 0 && <div className="text-xs text-white/55"><p>{Math.max(0, event.capacity - (event.reservedSeats || 0))} places remaining</p><div className="h-1 bg-white/10 mt-2"><div className="h-1 bg-[#B59431]" style={{ width: Math.min(100, ((event.reservedSeats || 0) / event.capacity) * 100) + "%" }} /></div></div>}
          {event.invitationOnly && <p className="text-[9px] uppercase tracking-[0.22em] text-[#B59431]">Invitation only · Please RSVP below</p>}
          <div><h3 className="font-serif text-2xl mb-2">Reserve your place</h3><p className="text-xs text-white/45 mb-6">Please share your details to register your attendance.</p><RSVPForm slug={event.slug} buttonText={event.ctaText || 'Confirm your attendance'} capacity={event.capacity || 0} remaining={Math.max(0, (event.capacity || 0) - (event.reservedSeats || 0))}/></div>
          <p className="text-[9px] text-white/30 leading-relaxed">Your RSVP details will be used to manage attendance for this event. Newsletter updates are optional and require your separate consent.</p>
        </section>
      </div>
      <footer className="border-t border-white/10 mt-16 pt-6 text-[9px] uppercase tracking-[0.2em] text-white/30 flex justify-between"><span>YAAAS · Yaa Asantewaa Agency</span><span>Art. Culture. Connection.</span></footer>
    </div>
  </main>;
}
