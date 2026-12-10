import { CheckCircle2, Circle, Copy, ExternalLink, Armchair, Ticket, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, getErrorMessage } from '../../api/client';
import { ErrorState, PageLoader, StatCard } from '../../components/ui/Feedback';
import { REGISTRATION_STATE_LABELS } from '../../lib/constants';
import { formatShortDate } from '../../lib/format';
import { copyText, publicEventUrl } from '../../lib/utils';
import { useEvent } from './EventLayout';

/** Fills days with no registrations so the chart has no gaps. */
function fillDays(points) {
  if (!points.length) return [];
  const counts = Object.fromEntries(points.map((p) => [p.date, p.count]));
  const start = new Date(`${points[0].date}T00:00:00`);
  const end = new Date();
  const days = [];
  for (let d = start; d <= end && days.length < 90; d.setDate(d.getDate() + 1)) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push({ date: formatShortDate(d), count: counts[key] || 0 });
  }
  return days;
}

export default function Overview() {
  const { event } = useEvent();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/events/${event._id}/stats`)
      .then(({ data }) => setStats(data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [event._id, event.registrationsCount, event.status]);

  if (error) return <ErrorState message={error} />;
  if (!stats) return <PageLoader />;

  const state = REGISTRATION_STATE_LABELS[stats.registrationState.code];
  const url = publicEventUrl(event.slug);
  const chartData = fillDays(stats.overTime);

  const checklist = [
    { done: true, label: 'Add event details', to: 'details' },
    { done: event.landingPage.sections.length > 0, label: 'Design the landing page', to: 'landing' },
    { done: event.formFields.length > 2, label: 'Customize the registration form', to: 'form' },
    { done: event.ticketCategories.length > 0, label: 'Set ticket categories', to: 'tickets' },
    { done: event.status === 'published', label: 'Publish the event', to: 'settings' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total registrations" value={stats.totalRegistrations} icon={Users} />
        <StatCard label="Seats remaining" value={stats.seatsRemaining} icon={Armchair} />
        <StatCard label="Capacity" value={stats.capacity} icon={Ticket} />
        <StatCard label="Registration status" value={<span className="text-lg">{state.label}</span>} hint={stats.registrationState.message} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold">Registrations over time</h2>
          {chartData.length ? (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ left: -20, right: 10 }}>
                  <defs>
                    <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" name="Registrations" stroke="#4f46e5" fill="url(#regFill)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-gray-500">The chart appears after the first registration.</p>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-semibold">Setup checklist</h2>
          <ul className="mt-4 space-y-3">
            {checklist.map((item) => (
              <li key={item.label}>
                <Link to={item.to} className="flex items-center gap-2 text-sm hover:text-indigo-600">
                  {item.done ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <Circle className="h-5 w-5 text-gray-300" />}
                  <span className={item.done ? 'text-gray-500 line-through' : 'font-medium'}>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-lg bg-gray-50 p-3">
            <p className="text-xs font-medium text-gray-500">Public link</p>
            <p className="mt-1 break-all text-sm">{url}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" className="btn-secondary btn-sm" onClick={() => copyText(url, 'Link copied')}>
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
              {event.status === 'published' && (
                <a href={url} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                  <ExternalLink className="h-3.5 w-3.5" /> Open
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold">Registrations per ticket category</h2>
        <div className="mt-4 space-y-4">
          {stats.perCategory.map((category) => {
            const percent = Math.min(100, Math.round((category.sold / category.quantity) * 100));
            return (
              <div key={category.id}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{category.name}</span>
                  <span className="text-gray-500">
                    {category.sold} / {category.quantity} ({category.remaining} left)
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-indigo-600" style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
