import axios from 'axios';

// Empty in development (Vite proxy) and when the API serves the built app.
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true, // send the httpOnly login cookie
});

/** A readable message for any failed request. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.request && !error?.response) return 'Cannot reach the server. Please check your connection.';
  return fallback;
}

/** Field errors from the API: { fieldName: "message" } */
export function getErrorDetails(error) {
  return error?.response?.data?.details || {};
}

/** Uploaded images are stored as "/uploads/images/x.jpg"; this makes them loadable. */
export function assetUrl(path) {
  if (!path) return '';
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${API_URL}${path}`;
}

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const { data } = await api.post('/uploads/image', formData);
  return data.url;
}
