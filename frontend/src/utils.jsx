import { CURRENCY } from './api/client.js';

export const money = (n) => `${CURRENCY}${Number(n || 0).toFixed(2)}`;

export const fmtDate = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

export const fmtTime = (t) => {
  const [h, m] = t.split(':');
  const d = new Date();
  d.setHours(Number(h), Number(m), 0, 0);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export const todayStr = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const fieldError = (errors, field) =>
  errors && errors[field] ? <div className="field-error">{errors[field][0]}</div> : null;

export const roleHome = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'staff') return '/staff';
  if (role === 'customer') return '/app';
  return null;
};

export const VALID_PAYMENT_METHODS = ['cash', 'gcash'];

export const hasValidPaymentMethod = (payment) =>
  Boolean(payment && VALID_PAYMENT_METHODS.includes(payment.payment_method));

export const canStaffPay = (appointment) =>
  Boolean(
    appointment &&
      appointment.status !== 'cancelled' &&
      appointment.payment?.payment_status !== 'paid',
  );
