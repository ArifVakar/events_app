import { CalendarCheck, CalendarDays, Plus, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../../api/client';
import { Badge, EmptyState, ErrorState, PageLoader, StatCard } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatDateTime } from '../../lib/format';

function EventRow({ event }) {
  return (
    <Link to={`/dashboard/events/${event._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-gray-50">
      <div className="min-w-0">
        <p className="truncate font-medium text-gray-900">{event.name}</p>
        <p className="text-sm text-gray-500">
          {formatDate(event.startsAt)} &middot; {event.mode === 'online' ? 'Online' : event.venue}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold">{event.registrationsCount}</p>
        <p className="text-xs text-gray-500">registered</p>
      </div>
    </Link>
  );
}

function EventList({ title, events, empty }) {
  return (
    <div className="card">
      <h2 className="border-b px-5 py-4 font-semibold">{title}</h2>
      {events.length ? (
        <div className="divide-y">{events.map((event) => <EventRow key={event._id} event={event} />)}</div>
      ) : (
        <p className="px-5 py-8 text-center text-sm text-gray-500">{empty}</p>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  useEffect(load, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <PageLoader />;

  const { stats, upcomingEvents, pastEvents, recentRegistrations } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Hello, {user.name}</h1>
          <p className="text-sm text-gray-500">Here is what is happening with your events.</p>
        </div>
        <Link to="/dashboard/events/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Create event
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total events" value={stats.totalEvents} icon={CalendarDays} />
        <StatCard label="Active events" value={stats.activeEvents} icon={CalendarCheck} hint="Published and not finished" />
        <StatCard label="Total registrations" value={stats.totalRegistrations} icon={Users} />
      </div>

      {stats.totalEvents === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events yet"
          description="Create your first event, design its landing page and start collecting registrations."
          action={
            <Link to="/dashboard/events/new" className="btn-primary">
              <Plus className="h-4 w-4" /> Create your first event
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <EventList title="Upcoming events" events={upcomingEvents} empty="No upcoming events." />
          <EventList title="Past events" events={pastEvents} empty="No past events yet." />
        </div>
      )}

      <div className="card">
        <h2 className="border-b px-5 py-4 font-semibold">Recent registrations</h2>
        {recentRegistrations.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Ticket</th>
                  <th className="px-5 py-3">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {recentRegistrations.map((r) => (
                  <tr key={r._id}>
                    <td className="px-5 py-3">
                      <p className="font-medium">{r.name}</p>
                      <p className="text-xs text-gray-500">{r.email}</p>
                    </td>
                    <td className="px-5 py-3">
                      {r.event ? (
                        <Link to={`/dashboard/events/${r.event._id}/participants`} className="text-indigo-600 hover:underline">
                          {r.event.name}
                        </Link>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <Badge color="indigo">{r.ticketCategory.name}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-gray-500">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-gray-500">No registrations yet. Share your event link to get started.</p>
        )}
      </div>
    </div>
  );
}
