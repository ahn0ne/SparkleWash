import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { money, roleHome } from '../../utils.jsx';
import './landing.css';

const BRAND = 'SparkleWash';

// Hero background image (/images/car-wash-hero.jpg) is configured in landing.css.

// EDIT ME: replace these placeholders with your real business details.
const CONTACT = {
  address: '308 Negra Arroyo Lane, Albuquerque, New Mexico',
  phone: '+1 505-555-0142',
  email: 'sparklewash@gmail.com',
  hours: 'Mon–Sun, 8:00 AM – 6:00 PM',
};

const ICONS = {
  drop: <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />,
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  tag: (
    <>
      <path d="M20.59 13.41l-7.18 7.18a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <path d="M7 7h.01" />
    </>
  ),
  check: (
    <>
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </>
  ),
  pin: (
    <>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  mail: (
    <>
      <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="M22 6l-10 7L2 6" />
    </>
  ),
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  close: <path d="M18 6L6 18M6 6l12 12" />,
  arrowRight: (
    <>
      <path d="M5 12h14" />
      <path d="M12 5l7 7-7 7" />
    </>
  ),
};

function Icon({ name }) {
  return (
    <svg
      className="lp-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#services', label: 'Services' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
];

const FEATURES = [
  { icon: 'calendar', title: 'Easy online booking', text: 'Book your wash from your phone or computer in under a minute, any time of day.' },
  { icon: 'tag', title: 'Clear, upfront pricing', text: 'Every service lists its price and duration, so you know what to expect before you book.' },
  { icon: 'clock', title: 'Pick your time slot', text: 'Choose a day and an available time that fits your schedule, with no waiting in line.' },
  { icon: 'check', title: 'Manage your bookings', text: 'See your appointment history and cancel or review a booking from your own account.' },
];

const STEPS = [
  { title: 'Create an account', text: 'Sign up for free with your email. It only takes a minute.' },
  { title: 'Choose a service', text: 'Pick the wash that suits your car from our service list.' },
  { title: 'Select day and time', text: 'See the available time slots and reserve the one you like.' },
  { title: 'Drive in and shine', text: 'Arrive at your time and leave with a spotless car.' },
];

export default function Landing() {
  const { user } = useAuth();
  const [services, setServices] = useState(null);
  const [error, setError] = useState(false);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24);
  const [open, setOpen] = useState(false);

  // Public services list (GET /api/services)
  useEffect(() => {
    let alive = true;
    api('/services')
      .then((data) => alive && setServices(Array.isArray(data) ? data : []))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);

  // Make the navbar solid once the page is scrolled
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMenu = () => setOpen(false);
  const dashboardHref = roleHome(user?.role) || '/login';
  const telHref = `tel:${CONTACT.phone.replace(/[^\d+]/g, '')}`;

  return (
    <div className="lp">
      {/* ---------------- Navigation ---------------- */}
      <header className={`lp-nav${scrolled ? ' scrolled' : ''}${open ? ' open' : ''}`}>
        <div className="lp-container lp-nav-inner">
          <a href="#home" className="lp-brand" onClick={closeMenu}>
            <span className="lp-brand-mark"><Icon name="drop" /></span>
            {BRAND}
          </a>

          <button
            type="button"
            className="lp-burger"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>

          <nav className="lp-nav-menu" aria-label="Main">
            <ul className="lp-nav-links">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={closeMenu}>{l.label}</a>
                </li>
              ))}
            </ul>
            <div className="lp-nav-actions">
              {user ? (
                <Link className="lp-nav-login" to={dashboardHref} onClick={closeMenu}>Dashboard</Link>
              ) : (
                <Link className="lp-nav-login" to="/login" onClick={closeMenu}>Login</Link>
              )}
              <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/app/book" onClick={closeMenu}>
                Book Now
                <Icon name="arrowRight" />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        {/* ---------------- Hero ---------------- */}
        <section id="home" className="lp-hero has-image">
          <div className="lp-hero-bg" />
          <div className="lp-hero-glow" aria-hidden="true" />
          <div className="lp-container lp-hero-grid">
            <div className="lp-hero-content">
              <span className="lp-eyebrow">Premium car care</span>
              <h1>Your Car Deserves <span>the Best.</span></h1>
              <p className="lp-lead">
                Professional car washing with simple online booking. Choose your service,
                pick a time that works for you, and drive in.
              </p>
              <div className="lp-hero-cta">
                <Link className="lp-btn lp-btn-primary lp-btn-lg" to="/app/book">
                  Book Now
                  <Icon name="arrowRight" />
                </Link>
                <a className="lp-btn lp-btn-ghost" href="#services">View Services</a>
              </div>
              <ul className="lp-trust">
                <li><span className="lp-trust-dot"><Icon name="calendar" /></span> Book online 24/7</li>
                <li><span className="lp-trust-dot"><Icon name="tag" /></span> Clear pricing</li>
                <li><span className="lp-trust-dot"><Icon name="clock" /></span> Choose your time slot</li>
              </ul>
            </div>
            <div className="lp-hero-art">
              <img
                src="/images/car-wash-hero.jpg"
                alt="Professional car wash service"
                className="lp-hero-photo"
              />
            </div>
          </div>
        </section>

        {/* ---------------- Services (light section) ---------------- */}
        <section id="services" className="lp-section lp-section-alt">
          <div className="lp-container">
            <header className="lp-section-head">
              <span className="lp-eyebrow">Our services</span>
              <h2>Choose the wash your car needs</h2>
              <p>Transparent prices and durations. Pick a service, then book your time slot online.</p>
            </header>

            {error && (
              <p className="lp-note lp-note-error">
                We couldn&apos;t load our services right now. Please try again in a moment.
              </p>
            )}
            {!error && !services && <p className="lp-note">Loading services…</p>}
            {services && services.length === 0 && (
              <p className="lp-note">No services are available right now. Please check back soon.</p>
            )}

            {services && services.length > 0 && (
              <div className="lp-services">
                {services.map((s) => {
                  const minutes = s.duration ?? s.duration_minutes;
                  return (
                    <article className="lp-card lp-service" key={s.service_id}>
                      <h3>{s.service_name}</h3>
                      <p>{s.description || 'Professional care for your car.'}</p>
                      <div className="lp-service-meta">
                        <span className="lp-price">{money(s.price)}</span>
                        {minutes ? (
                          <span className="lp-duration"><Icon name="clock" /> About {minutes} min</span>
                        ) : null}
                      </div>
                      <Link className="lp-btn lp-btn-primary lp-btn-block" to={`/app/book?service=${s.service_id}`}>
                        Book this service
                        <Icon name="arrowRight" />
                      </Link>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ---------------- Why Choose Us (dark section) ---------------- */}
        <section id="about" className="lp-section lp-about">
          <div className="lp-container">
            <header className="lp-section-head">
              <span className="lp-eyebrow">Why choose us</span>
              <h2>Car care that fits your day</h2>
              <p>{BRAND} makes it simple to keep your car clean, from booking to drive-out.</p>
            </header>
            <div className="lp-features">
              {FEATURES.map((f) => (
                <div className="lp-card lp-feature" key={f.title}>
                  <div className="lp-icon-box"><Icon name={f.icon} /></div>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- How It Works (light section) ---------------- */}
        <section id="how-it-works" className="lp-section lp-section-alt">
          <div className="lp-container">
            <header className="lp-section-head">
              <span className="lp-eyebrow">How it works</span>
              <h2>Four simple steps</h2>
              <p>From sign-up to a sparkling car, it only takes a few taps.</p>
            </header>
            <div className="lp-steps">
              {STEPS.map((s, i) => (
                <div className="lp-card lp-step" key={s.title}>
                  <div className="lp-step-num">{i + 1}</div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
            <div className="lp-center-cta">
              <Link className="lp-btn lp-btn-primary" to="/app/book">
                Book Now
                <Icon name="arrowRight" />
              </Link>
            </div>
          </div>
        </section>

        {/* ---------------- Contact (dark section) ---------------- */}
        <section id="contact" className="lp-section lp-contact">
          <div className="lp-container">
            <header className="lp-section-head">
              <span className="lp-eyebrow">Contact</span>
              <h2>Visit or get in touch</h2>
              <p>Questions before you book? We&apos;re happy to help.</p>
            </header>
            <div className="lp-contact-grid">
              <div className="lp-card lp-contact-card">
                <div className="lp-icon-box"><Icon name="pin" /></div>
                <h3>Address</h3>
                <p>{CONTACT.address}</p>
              </div>
              <div className="lp-card lp-contact-card">
                <div className="lp-icon-box"><Icon name="phone" /></div>
                <h3>Phone</h3>
                <a href={telHref}>{CONTACT.phone}</a>
              </div>
              <div className="lp-card lp-contact-card">
                <div className="lp-icon-box"><Icon name="mail" /></div>
                <h3>Email</h3>
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </div>
              <div className="lp-card lp-contact-card">
                <div className="lp-icon-box"><Icon name="clock" /></div>
                <h3>Opening hours</h3>
                <p>{CONTACT.hours}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ---------------- Footer ---------------- */}
      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-grid">
            <div>
              <a href="#home" className="lp-brand">
                <span className="lp-brand-mark"><Icon name="drop" /></span>
                {BRAND}
              </a>
              <p>Professional car washing with easy online booking.</p>
            </div>
            <div>
              <h4>Explore</h4>
              <ul>
                {NAV_LINKS.map((l) => (
                  <li key={l.href}><a href={l.href}>{l.label}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Account</h4>
              <ul>
                {user ? (
                  <li><Link to={dashboardHref}>Dashboard</Link></li>
                ) : (
                  <>
                    <li><Link to="/login">Login</Link></li>
                    <li><Link to="/register">Create an account</Link></li>
                  </>
                )}
                <li><Link to="/app/book">Book Now</Link></li>
              </ul>
            </div>
            <div>
              <h4>Contact</h4>
              <ul>
                <li>{CONTACT.address}</li>
                <li><a href={telHref}>{CONTACT.phone}</a></li>
                <li><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
              </ul>
            </div>
          </div>
          <div className="lp-footer-bottom">
            © {new Date().getFullYear()} {BRAND}. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
