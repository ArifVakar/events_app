export function formatEventWhen(startsAt, endsAt, timeZone) {
  const date = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(new Date(startsAt));
  const time = (value) =>
    new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone }).format(
      new Date(value)
    );
  return `${date}, ${time(startsAt)} - ${time(endsAt)}`;
}

/** "2027-01-15 10:30:00" in the given zone - sortable, good for CSV files. */
export function formatDateTimeForCsv(date, timeZone) {
  return new Date(date).toLocaleString('sv-SE', { timeZone });
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/** Makes user text safe to use inside a RegExp (for search). */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
