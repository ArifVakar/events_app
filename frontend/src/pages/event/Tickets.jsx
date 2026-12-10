import { Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { api, getErrorDetails, getErrorMessage } from '../../api/client';
import { Spinner, StatCard } from '../../components/ui/Feedback';
import { TextInput } from '../../components/ui/FormControls';
import { toDateTimeInput } from '../../lib/format';
import { useEvent } from './EventLayout';

function toForm(event) {
  return {
    categories: event.ticketCategories.map((c) => ({ _id: c._id, name: c.name, description: c.description, quantity: String(c.quantity), sold: c.sold })),
    maxRegistrations: event.maxRegistrations ? String(event.maxRegistrations) : '',
    registrationStart: toDateTimeInput(event.registrationStart),
    registrationEnd: toDateTimeInput(event.registrationEnd),
  };
}

function validate(form) {
  const errors = {};
  if (!form.categories.length) errors.ticketCategories = 'Add at least one ticket category.';
  form.categories.forEach((c, i) => {
    const quantity = Number(c.quantity);
    if (!c.name.trim()) errors[`ticketCategories.${i}.name`] = 'Name is required.';
    if (!Number.isInteger(quantity) || quantity < 1) errors[`ticketCategories.${i}.quantity`] = 'Must be a whole number of at least 1.';
    else if (quantity < c.sold) errors[`ticketCategories.${i}.quantity`] = `Already ${c.sold} registered.`;
  });
  const names = form.categories.map((c) => c.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) errors.ticketCategories = 'Ticket category names must be unique.';
  if (form.maxRegistrations && (!Number.isInteger(Number(form.maxRegistrations)) || Number(form.maxRegistrations) < 1)) {
    errors.maxRegistrations = 'Must be a whole number of at least 1.';
  }
  if (form.registrationStart && form.registrationEnd && form.registrationEnd <= form.registrationStart) {
    errors.registrationEnd = 'Must be after the start date.';
  }
  return errors;
}

export default function Tickets() {
  const { event, setEvent } = useEvent();
  const [form, setForm] = useState(() => toForm(event));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const updateCategory = (index, key, value) =>
    setForm({ ...form, categories: form.categories.map((c, i) => (i === index ? { ...c, [key]: value } : c)) });

  const addCategory = () =>
    setForm({ ...form, categories: [...form.categories, { name: '', description: '', quantity: '50', sold: 0 }] });

  const removeCategory = (index) => setForm({ ...form, categories: form.categories.filter((_, i) => i !== index) });

  const totalQuantity = form.categories.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);
  const capacity = form.maxRegistrations ? Math.min(totalQuantity, Number(form.maxRegistrations)) : totalQuantity;

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const payload = {
      ticketCategories: form.categories.map((c) => ({
        ...(c._id && { _id: c._id }),
        name: c.name.trim(),
        description: c.description.trim(),
        quantity: Number(c.quantity),
      })),
      maxRegistrations: form.maxRegistrations ? Number(form.maxRegistrations) : null,
      registrationStart: form.registrationStart ? new Date(form.registrationStart).toISOString() : null,
      registrationEnd: form.registrationEnd ? new Date(form.registrationEnd).toISOString() : null,
    };

    setSaving(true);
    try {
      const { data } = await api.put(`/events/${event._id}/tickets`, payload);
      setEvent(data.event);
      setForm(toForm(data.event));
      toast.success('Tickets and capacity saved.');
    } catch (err) {
      setErrors(getErrorDetails(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total capacity" value={capacity} hint={form.maxRegistrations ? 'Limited by the event maximum' : 'Sum of all categories'} />
        <StatCard label="Registered" value={event.registrationsCount} />
        <StatCard label="Seats remaining" value={Math.max(0, capacity - event.registrationsCount)} />
      </div>

      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Ticket categories</h2>
            <p className="text-sm text-gray-500">All tickets are free. Categories control who can register and how many.</p>
          </div>
          <button type="button" className="btn-secondary btn-sm" onClick={addCategory}>
            <Plus className="h-4 w-4" /> Add category
          </button>
        </div>
        {errors.ticketCategories && <p className="mb-3 text-sm text-red-600">{errors.ticketCategories}</p>}
        <div className="space-y-3">
          {form.categories.map((category, index) => (
            <div key={category._id || index} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_2fr_120px_auto] sm:items-start">
              <TextInput
                label="Name"
                required
                placeholder="e.g. Student Pass"
                value={category.name}
                onChange={(e) => updateCategory(index, 'name', e.target.value)}
                error={errors[`ticketCategories.${index}.name`]}
              />
              <TextInput
                label="Description"
                placeholder="Who is this ticket for?"
                value={category.description}
                onChange={(e) => updateCategory(index, 'description', e.target.value)}
              />
              <TextInput
                label="Quantity"
                type="number"
                min="1"
                required
                value={category.quantity}
                onChange={(e) => updateCategory(index, 'quantity', e.target.value)}
                error={errors[`ticketCategories.${index}.quantity`]}
                hint={category.sold ? `${category.sold} registered` : undefined}
              />
              <button
                type="button"
                className="icon-btn mt-6 text-red-500"
                onClick={() => removeCategory(index)}
                disabled={category.sold > 0 || form.categories.length === 1}
                title={category.sold > 0 ? 'People registered with this ticket' : 'Remove'}
                aria-label="Remove category"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <h2 className="font-semibold">Limits & registration dates</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextInput
            label="Maximum registrations for the event"
            type="number"
            min="1"
            placeholder="No extra limit"
            value={form.maxRegistrations}
            onChange={(e) => setForm({ ...form, maxRegistrations: e.target.value })}
            error={errors.maxRegistrations}
            hint="Optional. Caps the total across all categories."
          />
          <TextInput
            label="Registrations open"
            type="datetime-local"
            value={form.registrationStart}
            onChange={(e) => setForm({ ...form, registrationStart: e.target.value })}
            error={errors.registrationStart}
            hint="Empty = open as soon as published"
          />
          <TextInput
            label="Registrations close"
            type="datetime-local"
            value={form.registrationEnd}
            onChange={(e) => setForm({ ...form, registrationEnd: e.target.value })}
            error={errors.registrationEnd}
            hint="Empty = when the event starts"
          />
        </div>
        <p className="text-sm text-gray-500">
          Registrations stop automatically when seats run out or the closing date passes.
        </p>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save tickets
        </button>
      </div>
    </form>
  );
}
