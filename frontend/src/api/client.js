// Change this symbol to your currency (for example '₱' or '€')
export const CURRENCY = '₱';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export const getToken = () => localStorage.getItem('token');

export function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

// One function for every request to the Laravel API.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json', 'Content-Type': 'application/json' };
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is "php artisan serve" running?');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // empty response
  }

  if (!res.ok) {
    // Token expired or invalid: send the person back to the login page
    if (res.status === 401 && getToken()) {
      setToken(null);
      window.location.href = '/login';
    }
    const error = new Error(data?.message || 'Something went wrong. Please try again.');
    error.status = res.status;
    error.errors = data?.errors || {};
    throw error;
  }

  return data;
}
