import axios from 'axios';

function resolveApiBaseUrl() {
  const raw = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    ''
  ).trim();

  if (raw) {
    const cleaned = raw.replace(/\/+$/, '');
    return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  }

  if (import.meta.env.DEV) {
    return 'http://localhost:5000/api';
  }

  return '';
}

export const API_BASE_URL = resolveApiBaseUrl();
export const IS_API_CONFIGURED = Boolean(API_BASE_URL);
export const API_ORIGIN = API_BASE_URL ? API_BASE_URL.replace(/\/api\/?$/, '') : '';

export const TOKEN_STORAGE_KEY = 'nscb_customer_token';

const api = axios.create({
  baseURL: API_BASE_URL || '/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (!IS_API_CONFIGURED) {
    return Promise.reject(
      new Error(
        'Backend API URL is not configured. Set VITE_API_URL in your Vercel environment variables and redeploy.'
      )
    );
  }
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export function resolveBackendAssetUrl(pathOrUrl) {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${API_ORIGIN}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export default api;
