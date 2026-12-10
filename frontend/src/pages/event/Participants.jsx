import { ChevronLeft, ChevronRight, Download, FileDown, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { API_URL, api, getErrorMessage } from '../../api/client';
import { Badge, EmptyState, ErrorState, PageLoader, Spinner } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { formatDateTime } from '../../lib/format';
import { downloadBlob } from '../../lib/utils';
import { useEvent } from './EventLayout';

const EMPTY_FILTERS = { search: '', category: '', from: '', to: '' };

/** Converts the filter inputs to API query params (dates as full-day ranges in local time). */
function toParams(filters, page) {
  return {
    search: filters.search.trim() || undefined,
    category: filters.category || undefined,
    from: filters.from ? new Date(`${filters.from}T00:00:00`).toISOString() : undefined,
    to: filters.to ? new Date(`${filters.to}T23:59:59.999`).toISOString() : undefined,
    page,
  };
}

function AnswerValue({ answer, eventId, registrationId }) {
  if (answer.type === 'file') {
    return (
      <a
        href={`${API_URL}/api/events/${eventId}/registrations/${registrationId}/files/${answer.fieldId}`}
        className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
      >
        <FileDown className="h-4 w-4" /> {answer.value?.originalName || 'Download file'}
      </a>
    );
  }
  if (Array.isArray(answer.value)) return answer.value.join(', ');
  return String(answer.value ?? '-');
}

function ParticipantModal({ eventId, registrationId, onClose }) {
  const [registration, setRegistration] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!registrationId) return;
    setRegistration(null);
    setError('');
    api
      .get(`/events/${eventId}/registrations/${registrationId}`)
      .then(({ data }) => setRegistration(data.registration))
      .catch((err) => setError(getErrorMessage(err)));
  }, [eventId, registrationId]);

  return (
    <Modal open={Boolean(registrationId)} onClose={onClose} title="Participant details" size="lg">
      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : !registration ? (
        <PageLoader />
      ) : (
        <dl className="divide-y text-sm">
          {[
            ['Registration ID', <span className="font-mono">{registration.registrationId}</span>],
            ['Ticket category', <Badge color="indigo">{registration.ticketCategory.name}</Badge>],
            ['Registered at', formatDateTime(registration.createdAt)],
            ['Confirmation email', registration.emailSent ? 'Sent' : 'Not sent'],
          ]
            .concat(
              registration.answers.map((answer) => [
                answer.label,
                <AnswerValue answer={answer} eventId={eventId} registrationId={registration.registrationId} />,
              ])
            )
            .map(([label, value]) => (
              <div key={label} className="grid grid-cols-3 gap-3 py-2.5">
                <dt className="text-gray-500">{label}</dt>
                <dd className="col-span-2 break-words font-medium text-gray-900">{value}</dd>
              </div>
            ))}
        </dl>
      )}
    </Modal>
  );
}

export default function Participants() {
  const { event } = useEvent();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .get(`/events/${event._id}/registrations`, { params: toParams(filters, page) })
        .then(({ data }) => {
          setResult(data);
          setError('');
        })
        .catch((err) => setError(getErrorMessage(err)))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [event._id, filters, page]);

  const setFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  async function exportCsv() {
    setExporting(true);
    try {
      const { data } = await api.get(`/events/${event._id}/registrations/export`, {
        params: { ...toParams(filters, 1), page: undefined },
        responseType: 'blob',
      });
      downloadBlob(data, `${event.slug}-participants.csv`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Export failed.'));
    } finally {
      setExporting(false);
    }
  }

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              className="input pl-9"
              placeholder="Search name, email, phone or ID"
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
              aria-label="Search participants"
            />
          </div>
          <select className="input" value={filters.category} onChange={(e) => setFilter('category', e.target.value)} aria-label="Ticket category">
            <option value="">All tickets</option>
            {event.ticketCategories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <input type="date" className="input" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} aria-label="Registered from" title="Registered from" />
          <input type="date" className="input" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} aria-label="Registered until" title="Registered until" />
          <button type="button" className="btn-primary" onClick={exportCsv} disabled={exporting || !result?.total}>
            {exporting ? <Spinner /> : <Download className="h-4 w-4" />} Export CSV
          </button>
        </div>
        {hasFilters && (
          <button type="button" className="mt-2 text-sm text-indigo-600 hover:underline" onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}>
            Clear filters
          </button>
        )}
      </div>

      {error ? (
        <ErrorState message={error} />
      ) : !result ? (
        <PageLoader />
      ) : result.total === 0 ? (
        <EmptyState
          icon={Users}
          title={hasFilters ? 'No participants match these filters' : 'No registrations yet'}
          description={hasFilters ? 'Try a different search or date range.' : 'Publish your event and share the link to start collecting registrations.'}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b px-4 py-3 text-sm text-gray-600">
            <span>
              {result.total} participant{result.total === 1 ? '' : 's'}
            </span>
            {loading && <Spinner className="h-4 w-4 text-indigo-600" />}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">ID</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {result.registrations.map((r) => (
                  <tr key={r._id} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelected(r.registrationId)}>
                    <td className="px-4 py-3 font-medium text-indigo-700">{r.name}</td>
                    <td className="px-4 py-3">{r.email}</td>
                    <td className="whitespace-nowrap px-4 py-3">{r.phone || '-'}</td>
                    <td className="px-4 py-3">
                      <Badge color="indigo">{r.ticketCategory.name}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{r.registrationId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
            <span className="text-gray-500">
              Page {result.page} of {result.pages}
            </span>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <button type="button" className="btn-secondary btn-sm" disabled={page >= result.pages} onClick={() => setPage(page + 1)}>
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ParticipantModal eventId={event._id} registrationId={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
