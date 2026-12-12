import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import Icon from '../../components/Icons.jsx';
import { fieldError, fmtDate, fmtTime, money, todayStr } from '../../utils.jsx';

export default function BookAppointment() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [services, setServices] = useState([]);
  const [serviceId, setServiceId] = useState(params.get('service') || '');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    api('/services').then(setServices).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!date) return;
    api(`/availability?date=${date}`)
      .then(setSlots)
      .catch((e) => setError(e.message))
      .finally(() => setLoadingSlots(false));
  }, [date]);

  const service = services.find((s) => String(s.service_id) === String(serviceId));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    try {
      const created = await api('/appointments', {
        method: 'POST',
        body: {
          service_id: Number(serviceId),
          appointment_date: date,
          appointment_time: time,
          notes,
          payment_method: paymentMethod,
        },
      });
      nav(`/app/appointments/${created.appointment_id}`);
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || {});
      // refresh the slots in case one was just taken
      if (date) api(`/availability?date=${date}`).then(setSlots).catch(() => {});
      setTime('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Book a wash</h2>
          <p className="muted">Your request is sent to the car wash for confirmation.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="booking-layout" onSubmit={submit}>
        <div className="booking-steps">
          <div className="card booking-step-card">
            <div className="step-head">
              <span className="step-num">1</span>
              <div>
                <h3>Choose a service</h3>
                <p className="muted">Select the wash package for your vehicle.</p>
              </div>
            </div>

            <label className="field">
              1. Service
              <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
                <option value="">Choose a service…</option>
                {services.map((s) => (
                  <option key={s.service_id} value={s.service_id}>
                    {s.service_name} — {money(s.price)} ({s.duration} min)
                  </option>
                ))}
              </select>
              {fieldError(errors, 'service_id')}
            </label>

            {service && (
              <div className="selected-service-preview">
                <div>
                  <strong>{service.service_name}</strong>
                  <p>{service.description}</p>
                </div>
                <div className="selected-service-badges">
                  <span className="meta-pill">
                    <Icon name="clock" />
                    {service.duration} min
                  </span>
                  <span className="price-text">{money(service.price)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="card booking-step-card">
            <div className="step-head">
              <span className="step-num">2</span>
              <div>
                <h3>Select date &amp; time slot</h3>
                <p className="muted">Pick a date to check live bay availability.</p>
              </div>
            </div>

            <label className="field">
              2. Date
              <input
                type="date"
                min={todayStr()}
                value={date}
                onChange={(e) => {
                  const next = e.target.value;
                  setDate(next);
                  setTime('');
                  if (next) {
                    setLoadingSlots(true);
                  } else {
                    setSlots([]);
                    setLoadingSlots(false);
                  }
                }}
                required
              />
              {fieldError(errors, 'appointment_date')}
            </label>

            <div className="field" style={{ marginBottom: 0 }}>
              3. Time
              {!date && <div className="slot-placeholder">Choose a date to see the available times.</div>}
              {loadingSlots && <div className="slot-placeholder">Checking availability…</div>}
              {date && !loadingSlots && (
                <div className="slots">
                  {slots.map((s) => (
                    <button
                      type="button"
                      key={s.time}
                      disabled={!s.available}
                      className={`slot ${time === s.time ? 'selected' : ''}`}
                      onClick={() => setTime(s.time)}
                    >
                      {fmtTime(`${s.time}:00`)}
                      <small>{s.available ? `${s.remaining} open` : 'Full'}</small>
                    </button>
                  ))}
                </div>
              )}
              {fieldError(errors, 'appointment_time')}
            </div>
          </div>

          <div className="card booking-step-card">
            <div className="step-head">
              <span className="step-num">3</span>
              <div>
                <h3>Payment &amp; vehicle notes</h3>
                <p className="muted">Choose how you prefer to pay and add optional vehicle info.</p>
              </div>
            </div>

            <div className="field">
              4. Payment Type
              <div className="pay-options">
                <label className={`pay-option ${paymentMethod === 'cash' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="payment_method"
                    value="cash"
                    checked={paymentMethod === 'cash'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <span className="pay-option-icon">
                    <Icon name="revenue" />
                  </span>
                  <div className="pay-option-copy">
                    <strong>Cash</strong>
                    <span>Pay at the car wash</span>
                  </div>
                </label>

                <label className={`pay-option ${paymentMethod === 'gcash' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="payment_method"
                    value="gcash"
                    checked={paymentMethod === 'gcash'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <span className="pay-option-icon">
                    <Icon name="creditCard" />
                  </span>
                  <div className="pay-option-copy">
                    <strong>GCash</strong>
                    <span>Mobile wallet transfer</span>
                  </div>
                </label>
              </div>
            </div>

            <label className="field" style={{ marginBottom: 0 }}>
              Notes (optional)
              <textarea
                rows="3"
                maxLength="500"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Car model, plate number, special requests…"
              />
            </label>
          </div>
        </div>

        <aside className="card booking-summary">
          <div className="card-head">
            <h3>Booking summary</h3>
            <Icon name="calendar" />
          </div>

          <div className="summary-rows">
            <div className="summary-row">
              <span>Service</span>
              <strong>{service ? service.service_name : <span className="muted">Not selected</span>}</strong>
            </div>
            <div className="summary-row">
              <span>Duration</span>
              <strong>{service ? `${service.duration} min` : <span className="muted">—</span>}</strong>
            </div>
            <div className="summary-row">
              <span>Date</span>
              <strong>{date ? fmtDate(date) : <span className="muted">Select a date</span>}</strong>
            </div>
            <div className="summary-row">
              <span>Time</span>
              <strong>{time ? fmtTime(`${time}:00`) : <span className="muted">Select a time</span>}</strong>
            </div>
            <div className="summary-row">
              <span>Payment</span>
              <strong>{paymentMethod === 'gcash' ? 'GCash' : 'Cash'}</strong>
            </div>
          </div>

          <div className="summary-total">
            <span>Total</span>
            <strong>{service ? money(service.price) : '—'}</strong>
          </div>

          <button className="btn btn-primary btn-block" disabled={busy || !serviceId || !date || !time}>
            {busy ? 'Sending request…' : 'Request appointment'}
            {!busy && <Icon name="arrowRight" />}
          </button>

          <p className="summary-note">
            Your booking will be reviewed and confirmed by our team.
          </p>
        </aside>
      </form>
    </>
  );
}
