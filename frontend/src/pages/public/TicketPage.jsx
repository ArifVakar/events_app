import { CalendarDays, CheckCircle2, Clock, Download, MapPin, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { API_URL, api, getErrorMessage } from '../../api/client';
import { PageLoader } from '../../components/ui/Feedback';
import { formatDate, formatTimeRange } from '../../lib/format';
import NotFound from '../NotFound';

/** Confirmation page after registering, and the ticket link from the email. */
export default function TicketPage() {
  const { registrationId } = useParams();
  const location = useLocation();
  const justRegistered = location.state?.justRegistered;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/public/tickets/${registrationId}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [registrationId]);

  if (error) return <NotFound title="Ticket not found" message={error} />;
  if (!data) return <PageLoader label="Loading your ticket..." />;

  const { ticket, qrCode } = data;
  const { event } = ticket;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-md space-y-6">
        {justRegistered && (
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" />
            <h1 className="mt-3 text-2xl font-bold">You&apos;re registered!</h1>
            <p className="mt-1 text-gray-600">A confirmation email with your ticket is on its way.</p>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl bg-white shadow-lg">
          <div className="px-6 py-5 text-white" style={{ backgroundColor: event.primaryColor }}>
            <p className="text-xs font-semibold uppercase tracking-widest opacity-80">Event ticket</p>
            <h2 className="mt-1 text-xl font-bold">{event.name}</h2>
          </div>
          <div className="space-y-4 px-6 py-5">
            <div>
              <p className="text-xs uppercase text-gray-500">Attendee</p>
              <p className="font-semibold">{ticket.name}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-gray-500">Ticket</p>
              <p className="font-semibold">{ticket.ticketCategory}</p>
            </div>
            <ul className="space-y-1.5 text-sm text-gray-700">
              <li className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" /> {formatDate(event.startsAt)}
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4" /> {formatTimeRange(event.startsAt, event.endsAt)}
              </li>
              <li className="flex items-center gap-2">
                {event.mode === 'online' ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                {event.mode === 'online' ? 'Online - joining link is in your email' : event.venue}
              </li>
            </ul>
          </div>
          <div className="border-t border-dashed px-6 py-5 text-center">
            <img src={qrCode} alt={`QR code for ${ticket.registrationId}`} className="mx-auto h-48 w-48" />
            <p className="mt-2 font-mono text-lg font-semibold tracking-wider">{ticket.registrationId}</p>
            <p className="text-xs text-gray-500">Show this QR code at the entrance.</p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <a href={`${API_URL}/api/public/tickets/${ticket.registrationId}/pdf`} className="btn-primary flex-1">
            <Download className="h-4 w-4" /> Download ticket (PDF)
          </a>
          <Link to={`/event/${event.slug}`} className="btn-secondary flex-1">
            Back to event
          </Link>
        </div>
      </div>
    </div>
  );
}
