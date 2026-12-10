import toast from 'react-hot-toast';
import { api } from '../../api/client';
import EventForm from '../../components/events/EventForm';
import { useEvent } from './EventLayout';

export default function EditDetails() {
  const { event, setEvent } = useEvent();

  async function handleSave(payload) {
    const { data } = await api.put(`/events/${event._id}`, payload);
    setEvent(data.event);
    toast.success('Event details saved.');
  }

  return (
    <div className="max-w-3xl">
      <EventForm event={event} submitLabel="Save changes" onSubmit={handleSave} />
    </div>
  );
}
