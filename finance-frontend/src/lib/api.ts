import axios, { AxiosError } from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, clear auth and redirect to login
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/** Extract structured field errors from an API error response */
export function getApiError(error: unknown): {
  message: string;
  fieldErrors?: Record<string, string[]>;
} {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as {
      message?: string;
      fieldErrors?: Record<string, string[]>;
    } | undefined;
    return {
      message: data?.message || error.message || 'An unexpected error occurred',
      fieldErrors: data?.fieldErrors,
    };
  }
  return { message: 'An unexpected error occurred' };
}
