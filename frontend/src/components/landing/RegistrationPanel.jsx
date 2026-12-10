import { AlertCircle, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { api, getErrorDetails, getErrorMessage } from '../../api/client';
import { formatDateTime } from '../../lib/format';
import { validateAnswers } from '../../lib/formValidation';
import { cn } from '../../lib/utils';
import DynamicForm from '../forms/DynamicForm';
import { Spinner } from '../ui/Feedback';

export const BUTTON_RADIUS = { rounded: 'rounded-lg', pill: 'rounded-full', square: 'rounded-none' };

/** Ticket picker + dynamic form + submit. In preview mode everything shows but nothing is sent. */
export default function RegistrationPanel({ event, formFields, theme, isPreview }) {
  const navigate = useNavigate();
  const state = event.registration;
  const [ticketId, setTicketId] = useState('');
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pre-select the ticket when there is only one available
  useEffect(() => {
    const available = event.ticketCategories.filter((c) => c.remaining > 0);
    if (available.length === 1) setTicketId(available[0].id);
  }, [event.ticketCategories]);

  function handleChange(fieldId, value) {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
    setErrors((prev) => ({ ...prev, [fieldId]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    // 1. Same validation rules as the server, for instant feedback
    const { errors: fieldErrors } = validateAnswers(formFields, values);
    const nextErrors = { ...fieldErrors };
    if (!ticketId) nextErrors.ticketCategoryId = 'Please choose a ticket category.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setFormError('Please fix the highlighted fields.');
      return;
    }
    if (isPreview) {
      toast.success('The form is valid. (Preview - nothing was saved.)');
      return;
    }

    // 2. multipart/form-data so file fields can be sent too
    const formData = new FormData();
    formData.append('ticketCategoryId', ticketId);
    const answers = {};
    for (const field of formFields) {
      const value = values[field.fieldId];
      if (field.type === 'file') {
        if (value) formData.append(`file_${field.fieldId}`, value);
      } else if (value !== undefined) {
        answers[field.fieldId] = value;
      }
    }
    formData.append('answers', JSON.stringify(answers));

    setSubmitting(true);
    try {
      const { data } = await api.post(`/public/events/${event.slug}/register`, formData);
      navigate(`/ticket/${data.registrationId}`, { state: { justRegistered: true } });
    } catch (err) {
      setErrors(getErrorDetails(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const closed = !state.open && !isPreview;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 text-gray-900 shadow-lg sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--lp-heading-font)' }}>
          Register
        </h2>
        {state.open && (
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
            {state.seatsRemaining} seats left
          </span>
        )}
      </div>

      {isPreview && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Preview mode - the form works for testing but registrations are not saved.
          {!state.open && ` Visitors currently see: "${state.message}"`}
        </p>
      )}

      {closed ? (
        <div className="flex items-start gap-3 rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-gray-500" />
          <div>
            <p className="font-medium">{state.message}</p>
            {state.code === 'not_started' && state.opensAt && <p className="mt-1">Opens on {formatDateTime(state.opensAt)}.</p>}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <fieldset>
            <legend className="label">
              Ticket category <span className="text-red-500">*</span>
            </legend>
            <div className="space-y-2">
              {event.ticketCategories.map((category) => {
                const soldOut = category.remaining <= 0;
                return (
                  <label
                    key={category.id}
                    className={cn(
                      'flex items-start gap-3 rounded-lg border p-3 text-sm transition',
                      soldOut ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-gray-400',
                      ticketId === category.id ? 'border-2' : 'border-gray-200'
                    )}
                    style={ticketId === category.id ? { borderColor: theme.primaryColor } : undefined}
                  >
                    <input
                      type="radio"
                      name="ticketCategory"
                      className="mt-0.5 h-4 w-4"
                      style={{ accentColor: theme.primaryColor }}
                      disabled={soldOut}
                      checked={ticketId === category.id}
                      onChange={() => {
                        setTicketId(category.id);
                        setErrors((prev) => ({ ...prev, ticketCategoryId: undefined }));
                      }}
                    />
                    <span className="flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-medium">{category.name}</span>
                        <span className={cn('text-xs', soldOut ? 'text-red-600' : 'text-gray-500')}>
                          {soldOut ? 'Sold out' : `${category.remaining} left`}
                        </span>
                      </span>
                      {category.description && <span className="mt-0.5 block text-gray-500">{category.description}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.ticketCategoryId && <p className="mt-1 text-xs text-red-600">{errors.ticketCategoryId}</p>}
          </fieldset>

          <DynamicForm fields={formFields} values={values} errors={errors} onChange={handleChange} />

          {formError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={cn(
              'flex w-full items-center justify-center gap-2 px-4 py-3 font-semibold text-white transition hover:opacity-90 disabled:opacity-60',
              BUTTON_RADIUS[theme.buttonStyle]
            )}
            style={{ backgroundColor: theme.primaryColor }}
          >
            {submitting ? <Spinner /> : <Ticket className="h-4 w-4" />}
            {isPreview ? 'Test the form (preview)' : 'Complete Registration'}
          </button>
          <p className="text-center text-xs text-gray-500">Registration is free. You will get a confirmation email.</p>
        </form>
      )}
    </div>
  );
}
