import { ArrowLeft, ExternalLink, Eye, Rocket, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../../api/client';
import EventBadges from '../../components/events/EventBadges';
import { ErrorState, PageLoader, Spinner } from '../../components/ui/Feedback';
import { cn } from '../../lib/utils';

const TABS = [
  { to: '', label: 'Overview', end: true },
  { to: 'landing', label: 'Landing Page' },
  { to: 'form', label: 'Registration Form' },
  { to: 'tickets', label: 'Tickets & Capacity' },
  { to: 'participants', label: 'Participants' },
  { to: 'details', label: 'Event Details' },
  { to: 'settings', label: 'Settings' },
];

/** Child pages call useEvent() to get the loaded event and helpers. */
export const useEvent = () => useOutletContext();

export default function EventLayout() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState('');

  const load = useCallback(() => {
    setError('');
    api
      .get(`/events/${id}`)
      .then(({ data }) => setEvent(data.event))
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  useEffect(load, [load]);

  /** publish / unpublish / close-registrations / open-registrations / cancel */
  const runAction = useCallback(
    async (action, successMessage) => {
      setBusyAction(action);
      try {
        const { data } = await api.patch(`/events/${id}/status`, { action });
        setEvent(data.event);
        toast.success(successMessage);
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err));
        return false;
      } finally {
        setBusyAction('');
      }
    },
    [id]
  );

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!event) return <PageLoader />;

  const isPublished = event.status === 'published';

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <Link to="/dashboard/events" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft className="h-4 w-4" /> All events
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{event.name}</h1>
          <div className="mt-2">
            <EventBadges event={event} />
          </div>
          {event.takenDown && event.takedownReason && (
            <p className="mt-2 text-sm text-red-600">Reason from admin: {event.takedownReason}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/dashboard/events/${id}/preview`} className="btn-secondary">
            <Eye className="h-4 w-4" /> Preview
          </Link>
          {isPublished && (
            <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer" className="btn-secondary">
              <ExternalLink className="h-4 w-4" /> View live page
            </a>
          )}
          {event.status !== 'cancelled' &&
            (isPublished ? (
              <button type="button" className="btn-secondary" disabled={Boolean(busyAction)} onClick={() => runAction('unpublish', 'Event unpublished.')}>
                {busyAction === 'unpublish' ? <Spinner /> : <Undo2 className="h-4 w-4" />} Unpublish
              </button>
            ) : (
              <button type="button" className="btn-primary" disabled={Boolean(busyAction)} onClick={() => runAction('publish', 'Event published! Share your link.')}>
                {busyAction === 'publish' ? <Spinner /> : <Rocket className="h-4 w-4" />} Publish
              </button>
            ))}
        </div>
      </div>

      <nav className="-mx-4 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <NavLink
              key={tab.label}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium',
                  isActive ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-800'
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <Outlet context={{ event, setEvent, reload: load, runAction, busyAction }} />
    </div>
  );
}
