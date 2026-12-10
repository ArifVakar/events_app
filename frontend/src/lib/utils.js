import toast from 'react-hot-toast';

/** Joins class names, skipping false/empty values. */
export const cn = (...classes) => classes.filter(Boolean).join(' ');

/** Short random id for new sections / fields (letters and digits only). */
export const uid = () => Math.random().toString(36).slice(2, 10);

export const isValidUrl = (value) => /^https?:\/\/\S+$/i.test(value);

/** "#4f46e5", 0.1 -> "rgba(79, 70, 229, 0.1)" */
export function hexToRgba(hex, alpha) {
  const n = parseInt((hex || '#000000').slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Turns any YouTube link into an embeddable URL, or null. */
export function youtubeEmbedUrl(url) {
  const match = url?.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null;
}

export const publicEventUrl = (slug) => `${window.location.origin}/event/${slug}`;

export async function copyText(text, message = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error('Could not copy. Please copy it manually.');
  }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
