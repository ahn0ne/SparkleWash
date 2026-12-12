import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icons.jsx';

const NAV_ICONS = {
  '/app': 'dashboard',
  '/app/services': 'services',
  '/app/book': 'book',
  '/app/appointments': 'calendar',
  '/app/profile': 'user',
  '/admin': 'dashboard',
  '/admin/appointments': 'calendar',
  '/admin/services': 'services',
  '/admin/customers': 'customers',
  '/admin/staff': 'user',
  '/admin/reports': 'reports',
  '/staff': 'dashboard',
  '/staff/appointments': 'calendar',
  '/staff/services': 'services',
  '/staff/profile': 'user',
};

// Sidebar + top bar shared by the customer and admin areas
export default function DashboardLayout({ links, subtitle }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">
            <Icon name="droplet" />
          </span>
          <div className="brand-text">
            SparkleWash
            <small>{subtitle}</small>
          </div>
        </div>
        <div className="sidebar-section-label">Navigation</div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)}>
              <Icon name={NAV_ICONS[l.to]} />
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Open menu">
            <Icon name="menu" />
          </button>
          <div className="topbar-context">
            <span className="topbar-dot" aria-hidden="true" />
            <span>{subtitle} Workspace</span>
          </div>
          <div className="spacer" />
          <span className="who">
            {user.full_name} <em>{user.role}</em>
          </span>
          <button className="btn btn-light btn-sm" onClick={logout}>
            <Icon name="logout" />
            Log out
          </button>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
