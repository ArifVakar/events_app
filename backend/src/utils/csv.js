/**
 * Turns one value into a safe CSV cell.
 * - Arrays (checkbox answers) are joined with "; ".
 * - Cells that could run as a spreadsheet formula (=, @, +cmd, -cmd) get a leading
 *   apostrophe (CSV injection). Plain numbers such as "+91 98765 43210" are left alone.
 * - Cells with commas, quotes or new lines are wrapped in quotes.
 */
export function toCsvCell(value) {
  if (value === undefined || value === null) return '';
  let text = Array.isArray(value) ? value.join('; ') : String(value);

  const looksLikeFormula = /^[=@\t\r]/.test(text) || (/^[+-]/.test(text) && !/^[+-][\d\s().-]*$/.test(text));
  if (looksLikeFormula) text = `'${text}`;

  if (/[",\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv(headers, rows) {
  return [headers, ...rows].map((row) => row.map(toCsvCell).join(',')).join('\r\n');
}
