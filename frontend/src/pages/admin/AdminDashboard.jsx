import { Building2, CalendarDays, LogOut, Search, ShieldAlert, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../../api/client';
import Logo from '../../components/layout/Logo';
import { Badge, EmptyState, ErrorState, PageLoader, StatCard } from '../../components/ui/Feedback';
import { TextArea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../lib/format';
import { cn } from '../../lib/utils';

function OrganizationsTable({ organizations, onToggle, busyId }) {
  if (!organizations.length) return <EmptyState icon={Building2} title="No organizations yet" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Organization</th>
            <th className="px-4 py-3">Phone</th>
            <th className="px-4 py-3">Events</th>
            <th className="px-4 py-3">Registrations</th>
            <th className="px-4 py-3">Joined</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y">
          {organizations.map((org) => (
            <tr key={org._id}>
              <td className="px-4 py-3">
                <p className="font-medium">{org.name}</p>
                <p className="text-xs text-gray-500">{org.email}</p>
              </td>
              <td className="whitespace-nowrap px-4 py-3">{org.phone}</td>
              <td className="px-4 py-3">{org.eventCount}</td>
              <td className="px-4 py-3">{org.registrationCount}</td>
              <td className="whitespace-nowrap px-4 py-3 text-gray-500">{formatDate(org.createdAt)}</td>
              <td className="px-4 py-3">{org.isActive ? <Badge color="green">Active</Badge> : <Badge color="red">Deactivated</Badge>}</td>
              <td className="px-4 py-3 text-right">
                <button
                  type="button"
                  className={org.isActive ? 'btn-secondary btn-sm text-red-600' : 'btn-secondary btn-sm'}
                  disabled={busyId === org._id}
                  onClick={() => onToggle(org)}
                >
                  {org.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EventsTable({ events, onTakedown, onRestore, busyId }) {
  if (!events.length) return <EmptyState icon={CalendarDays} title="No events found" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Event</th>
            <th className="px-4 py-3">Organization</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Registrations</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y">
          {events.map((event) => (
            <tr key={event._id}>
              <td className="px-4 py-3">
                {event.status === 'published' && !event.takenDown ? (
                  <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline">
                    {event.name}
                  </a>
                ) : (
                  <p className="font-medium">{event.name}</p>
                )}
                {event.takenDown && event.takedownReason && <p className="text-xs text-red-600">Reason: {event.takedownReason}</p>}
              </td>
              <td className="px-4 py-3">{event.organization?.name || '-'}</td>
              <td className="whitespace-nowrap px-4 py-3 text-gray-500">{formatDate(event.startsAt)}</td>
              <td className="px-4 py-3">{event.registrationsCount}</td>
              <td className="px-4 py-3">
                {event.takenDown ? <Badge color="red">Taken down</Badge> : <Badge color={event.status === 'published' ? 'green' : 'gray'}>{event.status}</Badge>}
              </td>
              <td className="px-4 py-3 text-right">
                {event.takenDown ? (
                  <button type="button" className="btn-secondary btn-sm" disabled={busyId === event._id} onClick={() => onRestore(event)}>
                    Restore
                  </button>
                ) : (
                  <button type="button" className="btn-secondary btn-sm text-red-600" onClick={() => onTakedown(event)}>
                    Take down
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('organizations');
  const [stats, setStats] = useState(null);
  const [organizations, setOrganizations] = useState(null);
  const [events, setEvents] = useState(null);
  const [eventFilter, setEventFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [takedown, setTakedown] = useState(null); // event being taken down
  const [reason, setReason] = useState('');

  const loadStats = useCallback(() => api.get('/admin/stats').then(({ data }) => setStats(data)), []);
  const loadOrganizations = useCallback(() => api.get('/admin/organizations').then(({ data }) => setOrganizations(data.organizations)), []);
  const loadEvents = useCallback(
    () => api.get('/admin/events', { params: { filter: eventFilter, search: search || undefined } }).then(({ data }) => setEvents(data.events)),
    [eventFilter, search]
  );

  useEffect(() => {
    Promise.all([loadStats(), loadOrganizations()]).catch((err) => setError(getErrorMessage(err)));
  }, [loadStats, loadOrganizations]);

  useEffect(() => {
    const timer = setTimeout(() => loadEvents().catch((err) => setError(getErrorMessage(err))), 250);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  async function toggleOrganization(org) {
    setBusyId(org._id);
    try {
      await api.patch(`/admin/organizations/${org._id}/status`, { isActive: !org.isActive });
      toast.success(org.isActive ? `${org.name} deactivated.` : `${org.name} activated.`);
      await Promise.all([loadOrganizations(), loadStats()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function setEventTakedown(event, takenDown, takedownReason = '') {
    setBusyId(event._id);
    try {
      await api.patch(`/admin/events/${event._id}/takedown`, { takenDown, reason: takedownReason });
      toast.success(takenDown ? 'Event taken down.' : 'Event restored.');
      setTakedown(null);
      setReason('');
      await Promise.all([loadEvents(), loadStats()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/admin/login');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo to="/admin" />
            <Badge color="indigo">Admin</Badge>
          </div>
          <button type="button" className="btn-ghost" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        <h1 className="text-2xl font-bold">Platform overview</h1>
        {error && <ErrorState message={error} />}
        {!stats ? (
          <PageLoader />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Organizations" value={stats.organizations} icon={Building2} hint={`${stats.activeOrganizations} active`} />
            <StatCard label="Events" value={stats.events} icon={CalendarDays} hint={`${stats.publishedEvents} live`} />
            <StatCard label="Total registrations" value={stats.registrations} icon={Users} />
            <StatCard label="Taken down" value={stats.takenDownEvents} icon={ShieldAlert} />
          </div>
        )}

        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 pt-3">
            <div className="flex gap-1">
              {['organizations', 'events'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={cn(
                    'border-b-2 px-3 py-2 text-sm font-medium capitalize',
                    tab === t ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === 'events' && (
              <div className="flex gap-2 pb-3">
                <select className="input w-auto" value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} aria-label="Filter events">
                  <option value="all">All events</option>
                  <option value="published">Live</option>
                  <option value="takenDown">Taken down</option>
                </select>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                  <input className="input pl-9" placeholder="Search events" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>
            )}
          </div>
          {tab === 'organizations' ? (
            organizations ? <OrganizationsTable organizations={organizations} onToggle={toggleOrganization} busyId={busyId} /> : <PageLoader />
          ) : events ? (
            <EventsTable
              events={events}
              busyId={busyId}
              onTakedown={(event) => setTakedown(event)}
              onRestore={(event) => setEventTakedown(event, false)}
            />
          ) : (
            <PageLoader />
          )}
        </div>
      </main>

      <Modal
        open={Boolean(takedown)}
        onClose={() => setTakedown(null)}
        title={`Take down "${takedown?.name}"?`}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setTakedown(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-danger"
              disabled={busyId === takedown?._id}
              onClick={() => setEventTakedown(takedown, true, reason)}
            >
              Take down
            </button>
          </>
        }
      >
        <p className="mb-3 text-sm text-gray-600">
          The public page will disappear and registrations will stop. The organizer will see your reason.
        </p>
        <TextArea label="Reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Inappropriate content reported by users" />
      </Modal>
    </div>
  );
}
