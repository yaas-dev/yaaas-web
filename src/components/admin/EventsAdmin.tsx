"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { CalendarDays, ExternalLink, Save, Users, Download, CheckCircle2, Clock3 } from 'lucide-react';
import ImageUpload from '@/components/admin/ImageUpload';
import { getEventRSVPs, saveEvent, updateRSVPStatus } from '@/actions/eventActions';

type EventItem = {
  _id: string; slug: string; title: string; eyebrow: string; subtitle: string; description: string;
  date: string; time: string; venue: string; location: string; heroImage: string; ctaText: string;
  confirmationMessage: string; invitationOnly: boolean; published: boolean; capacity: number; reservedSeats: number;
};
type RSVP = { _id: string; fullName: string; email: string; phone?: string; guestCount: number; newsletterOptIn: boolean; status: 'RECEIVED'|'CONFIRMED'|'DECLINED'; createdAt: string };
const blank = (): Partial<EventItem> => ({
  slug: '', title: '',
  eyebrow: 'YAAAS × CALIENDI PRESENT', subtitle: 'A hosted tasting experience, collectors’ preview and artist talk.',
  description: 'Join us for an intimate evening bringing together art, conversation and a hosted tasting experience.',
  date: '2026-12-05', time: 'Time to be confirmed', venue: 'Le Caliendi', location: 'Lomé, Togo',
  heroImage: '', ctaText: 'Confirm your attendance',
  confirmationMessage: 'Thank you. Your RSVP has been received. Our team will be in touch to confirm your attendance.',
  invitationOnly: true, published: false, capacity: 0, reservedSeats: 0,
});
const input = 'w-full bg-black border border-white/10 px-4 py-3 text-sm text-white outline-none focus:border-[#B59431]';
const label = 'text-[10px] uppercase tracking-widest font-bold text-white/50';

export default function EventsAdmin({ initialEvents }: { initialEvents: EventItem[] }) {
  const [events, setEvents] = useState<EventItem[]>(initialEvents || []);
  const [draft, setDraft] = useState<Partial<EventItem> | null>(null);
  const [rsvps, setRsvps] = useState<Record<string, RSVP[]>>({});
  const [openId, setOpenId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const edit = (event?: EventItem) => setDraft(event ? { ...event } : blank());
  const update = (key: string, value: any) => setDraft(old => old ? { ...old, [key]: value } : old);

  const save = async () => {
    if (!draft) return;
    setBusy(true); setNotice('');
    const result = await saveEvent(draft);
    setBusy(false);
    if (!result.success) { setNotice(result.error || 'Could not save event.'); return; }
    setNotice('Event saved. Changes are now reflected on its RSVP page.');
    window.location.reload();
  };

  const toggleRSVPs = async (event: EventItem) => {
    if (openId === event._id) { setOpenId(''); return; }
    setOpenId(event._id);
    if (!rsvps[event._id]) {
      const rows = await getEventRSVPs(event._id);
      setRsvps(old => ({ ...old, [event._id]: rows }));
    }
  };

  const changeStatus = async (row: RSVP, eventId: string, status: RSVP['status']) => {
    const result = await updateRSVPStatus(row._id, status);
    if (result.success) {
      setRsvps(old => ({ ...old, [eventId]: old[eventId].map(item => item._id === row._id ? { ...item, status } : item) }));
      const delta = row.status === 'DECLINED' && status !== 'DECLINED' ? row.guestCount : row.status !== 'DECLINED' && status === 'DECLINED' ? -row.guestCount : 0;
      if (delta) setEvents(old => old.map(event => event._id === eventId ? { ...event, reservedSeats: Math.max(0, (event.reservedSeats || 0) + delta) } : event));
    } else {
      setNotice(result.error || 'Could not update RSVP status.');
    }
  };

  const exportGuests = (event: EventItem) => {
    const rows = rsvps[event._id] || [];
    const csvRows = [['Name','Email','Phone','Guest count','RSVP status','Newsletter opt-in','Registered at'], ...rows.map(r => [r.fullName,r.email,r.phone || '',String(r.guestCount),r.status,r.newsletterOptIn ? 'Yes' : 'No',new Date(r.createdAt).toISOString()])];
    const csv = csvRows.map(row => row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = event.slug + '-rsvps.csv'; a.click(); URL.revokeObjectURL(url);
  };

  return <div className="flex flex-col gap-8">
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div><p className="text-[#B59431] text-[10px] uppercase tracking-[0.25em] font-bold mb-3">Website management</p><h1 className="text-3xl md:text-4xl font-bold text-white">Events & RSVPs</h1><p className="text-sm text-white/40 mt-3 max-w-2xl">Create invitation pages, edit event details and manage guest registrations from one place.</p></div>
      <button onClick={() => edit()} className="bg-[#B59431] text-black px-5 py-3 text-xs font-bold uppercase tracking-widest">Create event page</button>
    </div>

    {notice && <p role="status" className="text-sm text-[#B59431]">{notice}</p>}

    {draft && <section className="bg-[#0a0a0a] border border-[#B59431]/30 p-6 md:p-8 flex flex-col gap-6">
      <div className="flex items-center justify-between"><h2 className="text-sm text-[#B59431] uppercase tracking-widest font-bold">{draft._id ? 'Edit event page' : 'New event page'}</h2><button onClick={() => setDraft(null)} className="text-xs text-white/50">Close</button></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="flex flex-col gap-2 md:col-span-2"><span className={label}>Event title *</span><input className={input} value={draft.title || ''} onChange={e=>update('title',e.target.value)} /></label>
        <label className="flex flex-col gap-2"><span className={label}>Page URL slug *</span><input className={input} value={draft.slug || ''} onChange={e=>update('slug',e.target.value)} /></label>
        <label className="flex flex-col gap-2"><span className={label}>Eyebrow</span><input className={input} value={draft.eyebrow || ''} onChange={e=>update('eyebrow',e.target.value)} /></label>
        <label className="flex flex-col gap-2 md:col-span-2"><span className={label}>Subtitle</span><input className={input} value={draft.subtitle || ''} onChange={e=>update('subtitle',e.target.value)} /></label>
        <label className="flex flex-col gap-2"><span className={label}>Date *</span><input type="date" className={input} value={draft.date || ''} onChange={e=>update('date',e.target.value)} /></label>
        <label className="flex flex-col gap-2"><span className={label}>Time</span><input className={input} value={draft.time || ''} onChange={e=>update('time',e.target.value)} /></label>
        <label className="flex flex-col gap-2"><span className={label}>Maximum capacity (people)</span><input type="number" min="0" step="1" className={input} value={draft.capacity ?? 0} onChange={e=>update('capacity',Math.max(0,Math.floor(Number(e.target.value)||0)))} /><span className="text-[10px] text-white/35">Enter 0 for unlimited capacity.</span></label>
        <label className="flex flex-col gap-2"><span className={label}>Venue</span><input className={input} value={draft.venue || ''} onChange={e=>update('venue',e.target.value)} /></label>
        <label className="flex flex-col gap-2"><span className={label}>City / Country</span><input className={input} value={draft.location || ''} onChange={e=>update('location',e.target.value)} /></label>
        <label className="flex flex-col gap-2 md:col-span-2"><span className={label}>Event description</span><textarea rows={4} className={input} value={draft.description || ''} onChange={e=>update('description',e.target.value)} /></label>
        <div className="md:col-span-2"><ImageUpload value={draft.heroImage || ''} onChange={value=>update('heroImage',value)} label="Event flyer / hero artwork" folder="yaaas/events" /></div>
        <label className="flex flex-col gap-2"><span className={label}>RSVP button text</span><input className={input} value={draft.ctaText || ''} onChange={e=>update('ctaText',e.target.value)} /></label>
        <label className="flex flex-col gap-2"><span className={label}>Post-submit message</span><textarea rows={3} className={input} value={draft.confirmationMessage || ''} onChange={e=>update('confirmationMessage',e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap gap-6 text-xs text-white/70">
        <label className="flex items-center gap-2"><input type="checkbox" checked={draft.invitationOnly !== false} onChange={e=>update('invitationOnly',e.target.checked)} className="accent-[#B59431]" /> Invitation only</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={draft.published === true} onChange={e=>update('published',e.target.checked)} className="accent-[#B59431]" /> Published / accepting RSVPs</label>
      </div>
      <div className="flex justify-end gap-3"><button onClick={()=>setDraft(null)} className="px-5 py-3 text-xs uppercase tracking-widest text-white/50">Cancel</button><button disabled={busy} onClick={save} className="inline-flex items-center gap-2 bg-[#B59431] text-black px-6 py-3 text-xs font-bold uppercase tracking-widest disabled:opacity-50"><Save size={15}/>{busy ? 'Saving...' : 'Save event page'}</button></div>
    </section>}

    <div className="flex flex-col gap-4">
      {events.map(event => {
        const rows = rsvps[event._id] || [];
        return <article key={event._id} className="bg-[#0a0a0a] border border-white/10 p-5 md:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex flex-col gap-2 min-w-0"><div className="flex items-center gap-3 flex-wrap"><span className={event.published ? 'text-green-400 text-[10px] uppercase tracking-widest font-bold' : 'text-white/35 text-[10px] uppercase tracking-widest font-bold'}>{event.published ? 'Live' : 'Draft'}</span><span className="text-white/25 text-[10px]">/{event.slug}</span></div><h2 className="text-lg font-semibold text-white">{event.title}</h2><p className="text-xs text-white/45 flex items-center gap-2"><CalendarDays size={13}/>{event.date} · {event.venue} · {event.location}</p><p className="text-xs text-white/45">{event.capacity > 0 ? (String(event.reservedSeats || 0) + " / " + event.capacity + " places reserved · " + Math.max(0,event.capacity-(event.reservedSeats || 0)) + " remaining") : (String(event.reservedSeats || 0) + " registered · Unlimited capacity")}</p></div>
            <div className="flex flex-wrap gap-2"><Link href={'/rsvp/'+event.slug} target="_blank" className="px-3 py-2 border border-white/15 text-white/65 text-[10px] uppercase tracking-widest inline-flex items-center gap-2"><ExternalLink size={13}/> Preview</Link><button onClick={()=>edit(event)} className="px-3 py-2 border border-[#B59431]/40 text-[#B59431] text-[10px] uppercase tracking-widest">Edit</button><button onClick={()=>toggleRSVPs(event)} className="px-3 py-2 border border-white/15 text-white/65 text-[10px] uppercase tracking-widest inline-flex items-center gap-2"><Users size={13}/> {openId === event._id ? 'Hide guests' : 'View guests'}</button></div>
          </div>
          {openId === event._id && <div className="mt-6 pt-5 border-t border-white/10">
            <div className="flex items-center justify-between gap-3 mb-4"><p className="text-xs text-white/50">{rows.length} RSVP registrations</p><button onClick={()=>exportGuests(event)} disabled={!rows.length} className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest text-[#B59431] disabled:opacity-30"><Download size={13}/> Export CSV</button></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead className="text-white/35 uppercase tracking-widest"><tr><th className="py-3 pr-4">Guest</th><th className="py-3 pr-4">Contact</th><th className="py-3 pr-4">Guests</th><th className="py-3 pr-4">Newsletter</th><th className="py-3 pr-4">Status</th><th className="py-3">Update</th></tr></thead><tbody>{rows.map(row=><tr key={row._id} className="border-t border-white/5"><td className="py-3 pr-4 text-white">{row.fullName}</td><td className="py-3 pr-4 text-white/55">{row.email}<br/>{row.phone || ''}</td><td className="py-3 pr-4 text-white/60">{row.guestCount}</td><td className="py-3 pr-4 text-white/60">{row.newsletterOptIn ? 'Opted in' : 'No'}</td><td className="py-3 pr-4 text-white/60">{row.status}</td><td className="py-3"><select aria-label={'Update RSVP status for '+row.fullName} value={row.status} onChange={e=>changeStatus(row,event._id,e.target.value as RSVP['status'])} className="bg-black border border-white/10 px-2 py-2 text-white"><option value="RECEIVED">Received</option><option value="CONFIRMED">Confirmed</option><option value="DECLINED">Declined</option></select></td></tr>)}</tbody></table>{rows.length===0 && <p className="text-sm text-white/35 py-8">No RSVPs received yet.</p>}</div>
          </div>}
        </article>;
      })}
    </div>
  </div>;
}
