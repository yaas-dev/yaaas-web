"use client";

import React, { useState } from 'react';
import { submitEventRSVP } from '@/actions/eventActions';

export default function RSVPForm({ slug, buttonText, capacity, remaining }: { slug: string; buttonText: string; capacity: number; remaining: number }) {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', guestCount: '1', newsletterOptIn: false, website: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const isFull = capacity > 0 && remaining <= 0;
  const maxGuests = capacity > 0 ? Math.min(10, remaining) : 10;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('');
    const result = await submitEventRSVP({ ...form, slug, guestCount: Number(form.guestCount) });
    setBusy(false);
    setError(!result.success);
    setMessage(result.success ? (result.message || 'Thank you. Your RSVP has been received.') : (result.error || 'Please try again.'));
    if (result.success) setForm({ fullName: '', email: '', phone: '', guestCount: '1', newsletterOptIn: false, website: '' });
  };

  const field = 'w-full bg-transparent border border-white/25 px-4 py-3 text-sm text-white placeholder:text-white/35 outline-none focus:border-[#B59431]';
  const label = 'block text-[10px] uppercase tracking-[0.18em] text-white/60 mb-2';

  if (isFull) return <div className="border border-white/15 p-5"><p className="text-sm text-white">This event is fully booked.</p><p className="text-xs text-white/45 mt-2">Thank you for your interest. Registration is now closed.</p></div>;

  return <form onSubmit={submit} className="flex flex-col gap-5">
    <label className="absolute -left-[10000px]" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>setForm({...form,website:e.target.value})}/></label>
    <label><span className={label}>Full name *</span><input required maxLength={140} autoComplete="name" className={field} placeholder="Your full name" value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})}/></label>
    <label><span className={label}>Email address *</span><input required type="email" maxLength={254} autoComplete="email" className={field} placeholder="Your email address" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
    <label><span className={label}>Phone number</span><input type="tel" maxLength={50} autoComplete="tel" className={field} placeholder="Your phone number" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
    <label><span className={label}>Number attending (including you)</span><select className={field} value={form.guestCount} onChange={e=>setForm({...form,guestCount:e.target.value})}>{Array.from({ length: Math.max(1, maxGuests) }, (_, i) => i + 1).map(n=><option className="bg-black" key={n} value={n}>{n}</option>)}</select></label>
    <label className="flex items-start gap-3 text-xs leading-relaxed text-white/55"><input type="checkbox" checked={form.newsletterOptIn} onChange={e=>setForm({...form,newsletterOptIn:e.target.checked})} className="mt-0.5 accent-[#B59431]"/><span>I'd also like to receive occasional news and updates from YAAAS Community. I can unsubscribe at any time.</span></label>
    <button disabled={busy} className="w-full bg-[#E9E3D8] text-black px-6 py-4 text-[11px] font-bold uppercase tracking-[0.18em] hover:bg-[#B59431] transition-colors disabled:opacity-50">{busy ? 'Submitting...' : buttonText}</button>
    {message && <p role="status" aria-live="polite" className={'text-sm '+(error ? 'text-red-300' : 'text-[#D7C9A5]')}>{message}</p>}
  </form>;
}
