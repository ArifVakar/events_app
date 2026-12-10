import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { assetUrl, getErrorDetails, getErrorMessage } from '../../api/client';
import { EVENT_CATEGORIES } from '../../lib/constants';
import { combineDateTime, toDateInput, toTimeInput } from '../../lib/format';
import { isValidEmail, isValidPhone } from '../../lib/formValidation';
import { cn, isValidUrl } from '../../lib/utils';
import { Spinner } from '../ui/Feedback';
import { SelectInput, TextArea, TextInput } from '../ui/FormControls';
import ImageUpload from '../ui/ImageUpload';

const STEPS = ['Basics', 'Date & Venue', 'Organizer & Contact', 'Media'];

// Which step each field lives on (to jump to the right step when the server reports an error)
const FIELD_STEP = {
  name: 0, description: 0, category: 0,
  date: 1, startTime: 1, endTime: 1, startsAt: 1, endsAt: 1, mode: 1, venue: 1, onlineLink: 1,
  'organizer.name': 2, 'organizer.email': 2, 'organizer.phone': 2, 'contact.email': 2, 'contact.phone': 2, 'contact.website': 2,
  banner: 3, logo: 3, gallery: 3, promoVideoUrl: 3,
};

function toFormValues(event, organizer) {
  return {
    name: event?.name || '',
    description: event?.description || '',
    category: event?.category || '',
    date: toDateInput(event?.startsAt),
    startTime: toTimeInput(event?.startsAt) || '10:00',
    endTime: toTimeInput(event?.endsAt) || '17:00',
    mode: event?.mode || 'offline',
    venue: event?.venue || '',
    onlineLink: event?.onlineLink || '',
    organizer: event?.organizer || { name: organizer?.name || '', email: organizer?.email || '', phone: organizer?.phone || '' },
    contact: event?.contact || { email: organizer?.email || '', phone: organizer?.phone || '', website: '' },
    banner: event?.banner || '',
    logo: event?.logo || '',
    gallery: event?.gallery || [],
    promoVideoUrl: event?.promoVideoUrl || '',
  };
}

/** Client-side checks for one step (the server checks everything again). */
function validateStep(step, v) {
  const e = {};
  if (step === 0) {
    if (v.name.trim().length < 3) e.name = 'Event name must be at least 3 characters.';
    if (v.description.trim().length < 10) e.description = 'Description must be at least 10 characters.';
    if (!v.category) e.category = 'Please choose a category.';
  }
  if (step === 1) {
    if (!v.date) e.date = 'Date is required.';
    if (!v.startTime) e.startTime = 'Start time is required.';
    if (!v.endTime) e.endTime = 'End time is required.';
    if (v.startTime && v.endTime && v.endTime <= v.startTime) e.endTime = 'End time must be after the start time.';
    if (v.mode === 'offline' && !v.venue.trim()) e.venue = 'Venue is required for offline events.';
    if (v.onlineLink && !isValidUrl(v.onlineLink)) e.onlineLink = 'Must start with http:// or https://';
  }
  if (step === 2) {
    if (v.organizer.name.trim().length < 2) e['organizer.name'] = 'Organizer name is required.';
    if (!isValidEmail(v.organizer.email)) e['organizer.email'] = 'Please enter a valid email address.';
    if (v.organizer.phone && !isValidPhone(v.organizer.phone)) e['organizer.phone'] = 'Please enter a valid phone number.';
    if (v.contact.email && !isValidEmail(v.contact.email)) e['contact.email'] = 'Please enter a valid email address.';
    if (v.contact.phone && !isValidPhone(v.contact.phone)) e['contact.phone'] = 'Please enter a valid phone number.';
    if (v.contact.website && !isValidUrl(v.contact.website)) e['contact.website'] = 'Must start with http:// or https://';
  }
  if (step === 3) {
    if (v.promoVideoUrl && !isValidUrl(v.promoVideoUrl)) e.promoVideoUrl = 'Must start with http:// or https://';
  }
  return e;
}

function toPayload(v) {
  const { date, startTime, endTime, ...rest } = v;
  return { ...rest, startsAt: combineDateTime(date, startTime), endsAt: combineDateTime(date, endTime) };
}

/**
 * Step-by-step event form. Used for "Create event" and "Edit details".
 * onSubmit(payload) must return a promise; errors from the API are shown on the right fields.
 */
export default function EventForm({ event, organizer, submitLabel, onSubmit }) {
  const isEdit = Boolean(event);
  const [values, setValues] = useState(() => toFormValues(event, organizer));
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // set('name', x) or set('organizer.email', x)
  function set(path, value) {
    const [key, sub] = path.split('.');
    setValues((prev) => (sub ? { ...prev, [key]: { ...prev[key], [sub]: value } } : { ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [path]: undefined }));
  }

  const bind = (path) => {
    const [key, sub] = path.split('.');
    return {
      name: path,
      value: sub ? values[key][sub] : values[key],
      onChange: (e) => set(path, e.target.value),
      error: errors[path],
    };
  };

  function goTo(target) {
    // Moving forward checks the current step first
    if (target > step) {
      const stepErrors = validateStep(step, values);
      if (Object.keys(stepErrors).length) return setErrors(stepErrors);
    }
    setStep(target);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!isEdit && step < STEPS.length - 1) return goTo(step + 1);

    // Check every step; jump to the first one with a problem
    for (let i = 0; i < STEPS.length; i += 1) {
      const stepErrors = validateStep(i, values);
      if (Object.keys(stepErrors).length) {
        setErrors(stepErrors);
        setStep(i);
        return;
      }
    }

    setSaving(true);
    try {
      await onSubmit(toPayload(values));
    } catch (err) {
      const details = getErrorDetails(err);
      // the API names them startsAt/endsAt; the form shows date/start/end inputs
      if (details.endsAt) details.endTime = details.endsAt;
      if (details.startsAt) details.date = details.startsAt;
      setErrors(details);
      setFormError(getErrorMessage(err));
      const firstStep = Math.min(...Object.keys(details).map((key) => FIELD_STEP[key] ?? 99));
      if (firstStep < 99) setStep(firstStep);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card overflow-hidden">
      {/* Step indicator */}
      <ol className="flex overflow-x-auto border-b bg-gray-50">
        {STEPS.map((label, index) => (
          <li key={label} className="flex-1">
            <button
              type="button"
              onClick={() => goTo(index)}
              className={cn(
                'flex w-full items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium',
                index === step ? 'border-b-2 border-indigo-600 text-indigo-700' : 'text-gray-500 hover:text-gray-800'
              )}
            >
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full text-xs',
                  index < step ? 'bg-indigo-600 text-white' : index === step ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-200'
                )}
              >
                {index < step ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="space-y-5 p-5 sm:p-6">
        {step === 0 && (
          <>
            <TextInput label="Event name" required placeholder="e.g. TechFest 2027" maxLength={120} {...bind('name')} />
            <SelectInput label="Category" required placeholder="Choose a category" options={EVENT_CATEGORIES} {...bind('category')} />
            <TextArea label="Description" required rows={6} placeholder="What is the event about? Who should attend?" {...bind('description')} />
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextInput label="Date" type="date" required {...bind('date')} />
              <TextInput label="Start time" type="time" required {...bind('startTime')} />
              <TextInput label="End time" type="time" required {...bind('endTime')} />
            </div>
            <div>
              <span className="label">Event type</span>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'offline', label: 'Offline (in person)' },
                  { value: 'online', label: 'Online' },
                ].map((option) => (
                  <label
                    key={option.value}
                    className={cn(
                      'cursor-pointer rounded-lg border p-3 text-sm font-medium',
                      values.mode === option.value ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'hover:bg-gray-50'
                    )}
                  >
                    <input type="radio" className="sr-only" checked={values.mode === option.value} onChange={() => set('mode', option.value)} />
                    {option.label}
                  </label>
                ))}
              </div>
            </div>
            <TextInput
              label={values.mode === 'offline' ? 'Venue / location' : 'Location (optional)'}
              required={values.mode === 'offline'}
              placeholder="Hall, building, city"
              {...bind('venue')}
            />
            {values.mode === 'online' && (
              <TextInput
                label="Online meeting link"
                placeholder="https://meet.example.com/..."
                hint="Only sent to registered participants in their confirmation email."
                {...bind('onlineLink')}
              />
            )}
          </>
        )}

        {step === 2 && (
          <>
            <h3 className="font-semibold text-gray-900">Organizer</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextInput label="Name" required {...bind('organizer.name')} />
              <TextInput label="Email" type="email" required {...bind('organizer.email')} />
              <TextInput label="Phone" type="tel" {...bind('organizer.phone')} />
            </div>
            <h3 className="pt-2 font-semibold text-gray-900">Public contact information</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextInput label="Contact email" type="email" {...bind('contact.email')} />
              <TextInput label="Contact phone" type="tel" {...bind('contact.phone')} />
              <TextInput label="Website" placeholder="https://" {...bind('contact.website')} />
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <ImageUpload label="Event banner" value={values.banner} onChange={(url) => set('banner', url)} hint="Wide image, about 1600 x 600 px." />
            <ImageUpload label="Event logo" value={values.logo} onChange={(url) => set('logo', url)} aspect="square" />
            <div>
              <span className="label">More event images (optional)</span>
              <div className="flex flex-wrap gap-3">
                {values.gallery.map((src, index) => (
                  <div key={src + index} className="relative">
                    <img src={assetUrl(src)} alt="" className="h-24 w-24 rounded-lg object-cover" />
                    <button
                      type="button"
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
                      onClick={() => set('gallery', values.gallery.filter((_, i) => i !== index))}
                      aria-label="Remove image"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {values.gallery.length < 12 && (
                  <ImageUpload value="" aspect="square" onChange={(url) => url && set('gallery', [...values.gallery, url])} />
                )}
              </div>
            </div>
            <TextInput label="Promotional video link (optional)" placeholder="https://youtube.com/watch?v=..." {...bind('promoVideoUrl')} />
          </>
        )}

        {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
      </div>

      <div className="flex items-center justify-between gap-3 border-t bg-gray-50 px-5 py-4 sm:px-6">
        <button type="button" className="btn-secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
          Back
        </button>
        <div className="flex gap-2">
          {isEdit && step < STEPS.length - 1 && (
            <button type="button" className="btn-secondary" onClick={() => goTo(step + 1)}>
              Next
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving && <Spinner />}
            {!isEdit && step < STEPS.length - 1 ? 'Next' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
