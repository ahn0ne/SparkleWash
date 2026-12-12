import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../../components/Icons.jsx';
import { roleHome } from '../../utils.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const home = roleHome(user?.role);
  if (user && home) return <Navigate to={home} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const u = await login(email, password);
      const target = roleHome(u?.role);
      if (!target) {
        setError('Unsupported account role.');
        return;
      }
      nav(target, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-shell">
        <div className="auth-showcase">
          <div>
            <div className="auth-brand">
              <span className="brand-mark">
                <Icon name="droplet" />
              </span>
              <span>SparkleWash</span>
            </div>
            <h2>Premium car care, booked in seconds.</h2>
            <p className="auth-showcase-lead">
              Sign in to schedule your next wash, check live bay slots, and track your appointments.
            </p>
            <ul className="auth-perks">
              <li>
                <span className="auth-perk-icon"><Icon name="calendar" /></span>
                <span>24/7 online appointment scheduling</span>
              </li>
              <li>
                <span className="auth-perk-icon"><Icon name="clock" /></span>
                <span>Real-time bay availability</span>
              </li>
              <li>
                <span className="auth-perk-icon"><Icon name="shield" /></span>
                <span>Instant status tracking &amp; wash history</span>
              </li>
            </ul>
          </div>
          <div className="auth-showcase-foot">
            SparkleWash Appointment &amp; Operations Platform
          </div>
        </div>

        <form className="auth-card" onSubmit={submit}>
          <Link to="/" className="back-home">
            <Icon name="arrowLeft" />
            Back to Home
          </Link>

          <h1>SparkleWash</h1>
          <p className="auth-sub">Log in to your account to continue.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <label className="field">
            Email
            <div className="input-icon-wrap">
              <Icon name="mail" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </div>
          </label>

          <label className="field">
            Password
            <div className="input-icon-wrap">
              <Icon name="lock" />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
          </label>

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
            {!busy && <Icon name="arrowRight" />}
          </button>

          <p className="auth-foot">
            New here? <Link to="/register">Create a customer account</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
