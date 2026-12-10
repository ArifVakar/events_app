import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import EventForm from '../../components/events/EventForm';
import { useAuth } from '../../context/AuthContext';

export default function CreateEvent() {
  const { user } = useAuth();
  const navigate = useNavigate();

  async function handleCreate(payload) {
    const { data } = await api.post('/events', payload);
    toast.success('Event created! Now design its landing page.');
    navigate(`/dashboard/events/${data.event._id}/landing`);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/dashboard/events" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft className="h-4 w-4" /> Back to events
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Create a new event</h1>
        <p className="text-sm text-gray-500">
          Fill in the basics. Next you will design the landing page, the registration form and the tickets.
        </p>
      </div>
      <EventForm organizer={user} submitLabel="Create event" onSubmit={handleCreate} />
    </div>
  );
}
