export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "TechFest 2027!" -> "techfest-2027" */
export function slugify(text) {
  const slug = String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // strip accents: "Café" -> "Cafe"
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return slug || 'event';
}

/**
 * Adds -2, -3 ... until the slug is free.
 * `isTaken` is an async function so this stays testable without a database.
 */
export async function uniqueSlug(base, isTaken) {
  let slug = base;
  let counter = 2;
  while (await isTaken(slug)) {
    slug = `${base}-${counter}`;
    counter += 1;
  }
  return slug;
}
