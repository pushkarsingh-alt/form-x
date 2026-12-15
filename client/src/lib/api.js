const DEFAULT_PROD_API_URL = 'https://formx-api.onrender.com';

export function resolveApiRoot(env = import.meta.env) {
  const raw = typeof env?.VITE_API_URL === 'string' ? env.VITE_API_URL.trim() : '';
  const configured = raw === '/' ? '' : raw;
  const base = configured || (env?.PROD ? DEFAULT_PROD_API_URL : '');
  const normalized = base.replace(/\/+$/, '').replace(/\/api$/, '');
  return `${normalized}/api`;
}

export const API_ROOT = resolveApiRoot();

export function getToken() {
  return localStorage.getItem('formx_token');
}

export function setSession({ token, admin }) {
  localStorage.setItem('formx_token', token);
  localStorage.setItem('formx_admin', JSON.stringify(admin));
}

export function clearSession() {
  localStorage.removeItem('formx_token');
  localStorage.removeItem('formx_admin');
}

export function getStoredAdmin() {
  const value = localStorage.getItem('formx_admin');
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    clearSession();
    return null;
  }
}

export async function apiFetch(path, options = {}) {
  const headers = { ...options.headers };
  const token = getToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return fetch(`${API_ROOT}${normalizedPath}`, { ...options, headers });
}

export async function apiRequest(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const response = await apiFetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    if (data.details) error.details = data.details;
    throw error;
  }
  return data;
}

export async function parseCsvResponse(response, fallbackFilename = 'export.csv') {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (contentType.includes('application/json')) {
      const payload = await response.json().catch(() => null);
      if (payload?.error) message = payload.error;
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (!contentType.includes('text/csv')) {
    throw new Error('Export failed: server did not return CSV data.');
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
  const filename = filenameMatch?.[1] || fallbackFilename;

  return { blob, filename };
}
