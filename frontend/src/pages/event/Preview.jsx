import { ArrowLeft, Monitor, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../../api/client';
import LandingPage from '../../components/landing/LandingPage';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import { cn } from '../../lib/utils';

/** Full-screen preview of the saved landing page, before (or after) publishing. */
export default function Preview() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [device, setDevice] = useState('desktop');

  useEffect(() => {
    api
      .get(`/events/${id}/preview`)
      .then(({ data }) => setEvent(data.event))
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  if (error) return <div className="p-6"><ErrorState message={error} /></div>;
  if (!event) return <PageLoader />;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 bg-gray-900 px-4 py-2 text-sm text-white">
        <Link to={`/dashboard/events/${id}/landing`} className="inline-flex items-center gap-1 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to editor
        </Link>
        <span className="hidden sm:inline">Preview - this is how visitors will see your page</span>
        <div className="flex gap-1">
          <button type="button" onClick={() => setDevice('desktop')} className={cn('rounded p-1.5', device === 'desktop' && 'bg-white/20')} aria-label="Desktop">
            <Monitor className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setDevice('mobile')} className={cn('rounded p-1.5', device === 'mobile' && 'bg-white/20')} aria-label="Mobile">
            <Smartphone className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className={cn('mx-auto bg-white', device === 'mobile' ? 'my-6 max-w-[390px] overflow-hidden rounded-2xl shadow-xl' : 'w-full')}>
        <LandingPage event={event} mode="preview" />
      </div>
    </div>
  );
}
