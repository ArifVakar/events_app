import { Ban, Copy, DoorClosed, DoorOpen, ExternalLink, Rocket, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Feedback';
import { ConfirmDialog } from '../../components/ui/Modal';
import { copyText, publicEventUrl } from '../../lib/utils';
import { useEvent } from './EventLayout';

function Row({ title, description, children }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </div>
  );
}

export default function Settings() {
  const { event, runAction, busyAction } = useEvent();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(null); // 'cancel' | 'delete'
  const [deleting, setDeleting] = useState(false);
  const url = publicEventUrl(event.slug);
  const cancelled = event.status === 'cancelled';
  const busy = Boolean(busyAction);

  const actionButton = (action, label, Icon, message, className = 'btn-secondary') => (
    <button type="button" className={className} disabled={busy} onClick={() => runAction(action, message)}>
      {busyAction === action ? <Spinner /> : <Icon className="h-4 w-4" />} {label}
    </button>
  );

  async function deleteEvent() {
    setDeleting(true);
    try {
      await api.delete(`/events/${event._id}`);
      toast.success('Event deleted.');
      navigate('/dashboard/events', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="card p-5">
        <h2 className="font-semibold">Public link</h2>
        <p className="text-sm text-gray-500">Anyone with this link can view the page and register (once published).</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input className="input font-mono" value={url} readOnly onFocus={(e) => e.target.select()} aria-label="Public link" />
          <button type="button" className="btn-secondary" onClick={() => copyText(url, 'Link copied')}>
            <Copy className="h-4 w-4" /> Copy
          </button>
          {event.status === 'published' && (
            <a href={url} target="_blank" rel="noreferrer" className="btn-secondary">
              <ExternalLink className="h-4 w-4" /> Open
            </a>
          )}
        </div>
      </div>

      <div className="card divide-y px-5">
        <Row
          title="Publishing"
          description={
            event.status === 'published' ? 'The event page is live.' : cancelled ? 'The event is cancelled.' : 'The event is a draft - only you can see it.'
          }
        >
          {!cancelled &&
            (event.status === 'published'
              ? actionButton('unpublish', 'Unpublish', Undo2, 'Event unpublished.')
              : actionButton('publish', 'Publish', Rocket, 'Event published!', 'btn-primary'))}
        </Row>
        <Row
          title="Registrations"
          description={event.registrationsClosed ? 'Closed manually - nobody can register.' : 'Open (still limited by seats and dates).'}
        >
          {!cancelled &&
            (event.registrationsClosed
              ? actionButton('open-registrations', 'Reopen registrations', DoorOpen, 'Registrations reopened.')
              : actionButton('close-registrations', 'Close registrations', DoorClosed, 'Registrations closed.'))}
        </Row>
      </div>

      <div className="card border-red-200 px-5">
        <h2 className="pt-4 font-semibold text-red-700">Danger zone</h2>
        <div className="divide-y">
          {!cancelled && (
            <Row title="Cancel event" description="The page stays online with a 'cancelled' notice and registrations stop.">
              <button type="button" className="btn-secondary text-red-600" onClick={() => setConfirm('cancel')}>
                <Ban className="h-4 w-4" /> Cancel event
              </button>
            </Row>
          )}
          <Row title="Delete event" description="Permanently deletes the event and all its registrations.">
            <button type="button" className="btn-danger" onClick={() => setConfirm('delete')}>
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </Row>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'cancel'}
        title="Cancel this event?"
        message="Visitors will see that the event is cancelled and nobody can register. This cannot be undone."
        confirmLabel="Cancel event"
        danger
        loading={busyAction === 'cancel'}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          if (await runAction('cancel', 'Event cancelled.')) setConfirm(null);
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this event?"
        message={`"${event.name}" and its ${event.registrationsCount} registrations will be permanently deleted.`}
        confirmLabel="Delete forever"
        danger
        loading={deleting}
        onClose={() => setConfirm(null)}
        onConfirm={deleteEvent}
      />
    </div>
  );
}
