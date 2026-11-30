import EventsAdmin from '@/components/admin/EventsAdmin';
import { getAdminEvents } from '@/actions/eventActions';

export const dynamic = 'force-dynamic';

export default async function EventsAdminPage() {
  const events = await getAdminEvents();
  return <EventsAdmin initialEvents={events} />;
}
