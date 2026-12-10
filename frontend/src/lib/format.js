const pad = (n) => String(n).padStart(2, '0');

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export const formatShortDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export const formatTime = (value) =>
  new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

export const formatDateTime = (value) => `${formatDate(value)}, ${formatTime(value)}`;

export const formatTimeRange = (start, end) => `${formatTime(start)} - ${formatTime(end)}`;

/** Date -> "2027-01-15" in the user's local time (for <input type="date">) */
export function toDateInput(value) {
  if (!value) return '';
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Date -> "09:30" (for <input type="time">) */
export function toTimeInput(value) {
  if (!value) return '';
  const d = new Date(value);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Date -> "2027-01-15T09:30" (for <input type="datetime-local">) */
export function toDateTimeInput(value) {
  return value ? `${toDateInput(value)}T${toTimeInput(value)}` : '';
}

/** Local date + time inputs -> ISO string for the API */
export function combineDateTime(date, time) {
  return new Date(`${date}T${time}`).toISOString();
}
