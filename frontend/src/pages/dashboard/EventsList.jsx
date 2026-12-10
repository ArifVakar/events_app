import { CalendarDays, MapPin, Plus, Search, Users, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, assetUrl, getErrorMessage } from '../../api/client';
import EventBadges from '../../components/events/EventBadges';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { formatDate } from '../../lib/format';
import { cn } from '../../lib/utils';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function EventsList() {
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Small delay so we don't call the API on every key press
    const timer = setTimeout(() => {
      setError('');
      api
        .get('/events', { params: { status: filter || undefined, search: search || undefined } })
        .then(({ data }) => setEvents(data.events))
        .catch((err) => setError(getErrorMessage(err)));
    }, 250);
    return () => clearTimeout(timer);
  }, [filter, search]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">My events</h1>
        <Link to="/dashboard/events/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Create event
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-lg bg-gray-100 p-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              className={cn(
                'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium',
                filter === f.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input className="input pl-9" placeholder="Search events" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {error ? (
        <ErrorState message={error} />
      ) : !events ? (
        <PageLoader />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={filter || search ? 'No events match' : 'No events yet'}
          description={filter || search ? 'Try another filter or search.' : 'Create your first event to get started.'}
          action={
            !filter && !search && (
              <Link to="/dashboard/events/new" className="btn-primary">
                <Plus className="h-4 w-4" /> Create event
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Link key={event._id} to={`/dashboard/events/${event._id}`} className="card overflow-hidden transition hover:shadow-md">
              {event.banner ? (
                <img src={assetUrl(event.banner)} alt="" className="aspect-[3/1] w-full object-cover" />
              ) : (
                <div className="aspect-[3/1] w-full bg-gradient-to-r from-indigo-500 to-purple-500" />
              )}
              <div className="space-y-2 p-4">
                <EventBadges event={event} />
                <h2 className="font-semibold text-gray-900">{event.name}</h2>
                <p className="flex items-center gap-1.5 text-sm text-gray-500">
                  <CalendarDays className="h-4 w-4" /> {formatDate(event.startsAt)}
                </p>
                <p className="flex items-center gap-1.5 truncate text-sm text-gray-500">
                  {event.mode === 'online' ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                  {event.mode === 'online' ? 'Online' : event.venue}
                </p>
                <p className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                  <Users className="h-4 w-4" /> {event.registrationsCount} / {event.capacity} registered
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
