import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../../api/client';
import LandingPage from '../../components/landing/LandingPage';
import { PageLoader } from '../../components/ui/Feedback';
import NotFound from '../NotFound';

/** The page anyone can open without logging in: /event/:slug */
export default function PublicEvent() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setEvent(null);
    setError(null);
    api
      .get(`/public/events/${slug}`)
      .then(({ data }) => {
        setEvent(data.event);
        document.title = `${data.event.name} | EventHive`;
      })
      .catch((err) => setError({ status: err.response?.status, message: getErrorMessage(err) }));
  }, [slug]);

  if (error) {
    return error.status === 404 ? (
      <NotFound title="Event not found" message="This event does not exist or is not published yet." />
    ) : (
      <NotFound title="Something went wrong" message={error.message} />
    );
  }
  if (!event) return <PageLoader label="Loading event..." />;

  return <LandingPage event={event} mode="public" />;
}
