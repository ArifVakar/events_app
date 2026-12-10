import { REGISTRATION_STATE_LABELS } from '../../lib/constants';
import { Badge } from '../ui/Feedback';

const STATUS = {
  draft: { label: 'Draft', color: 'gray' },
  published: { label: 'Published', color: 'green' },
  cancelled: { label: 'Cancelled', color: 'red' },
};

/** Status badge (+ registration state when published). */
export default function EventBadges({ event }) {
  const status = STATUS[event.status];
  const registration = event.registrationState && REGISTRATION_STATE_LABELS[event.registrationState.code];
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {event.takenDown ? <Badge color="red">Taken down by admin</Badge> : <Badge color={status.color}>{status.label}</Badge>}
      {event.status === 'published' && !event.takenDown && registration && (
        <Badge color={registration.color}>{registration.label}</Badge>
      )}
    </span>
  );
}
