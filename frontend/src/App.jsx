import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';

import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';

import CustomerDashboard from './pages/customer/Dashboard.jsx';
import Services from './pages/customer/Services.jsx';
import BookAppointment from './pages/customer/BookAppointment.jsx';
import Appointments from './pages/customer/Appointments.jsx';
import AppointmentDetail from './pages/customer/AppointmentDetail.jsx';
import Profile from './pages/customer/Profile.jsx';

import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminAppointments from './pages/admin/Appointments.jsx';
import AdminServices from './pages/admin/Services.jsx';
import AdminCustomers from './pages/admin/Customers.jsx';
import AdminStaff from './pages/admin/Staff.jsx';
import AdminReports from './pages/admin/Reports.jsx';
import StaffDashboard from './pages/staff/Dashboard.jsx';
import StaffAppointments from './pages/staff/Appointments.jsx';
import StaffAppointmentDetail from './pages/staff/AppointmentDetail.jsx';
import StaffServices from './pages/staff/Services.jsx';
import Landing from './pages/public/Landing.jsx';

const customerLinks = [
  { to: '/app', label: 'Dashboard', end: true },
  { to: '/app/services', label: 'Services' },
  { to: '/app/book', label: 'Book a wash' },
  { to: '/app/appointments', label: 'My appointments' },
  { to: '/app/profile', label: 'My profile' },
];

const adminLinks = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/appointments', label: 'Appointments' },
  { to: '/admin/services', label: 'Services' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/staff', label: 'Staff' },
  { to: '/admin/reports', label: 'Reports' },
];

const staffLinks = [
  { to: '/staff', label: 'Dashboard', end: true },
  { to: '/staff/appointments', label: 'Appointments' },
  { to: '/staff/services', label: 'Services' },
  { to: '/staff/profile', label: 'My profile' },
];

function Home() {
  return <Landing />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/app"
        element={
          <ProtectedRoute role="customer">
            <DashboardLayout links={customerLinks} subtitle="Customer" />
          </ProtectedRoute>
        }
      >
        <Route index element={<CustomerDashboard />} />
        <Route path="services" element={<Services />} />
        <Route path="book" element={<BookAppointment />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="appointments/:id" element={<AppointmentDetail />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <DashboardLayout links={adminLinks} subtitle="Administrator" />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="appointments" element={<AdminAppointments />} />
        <Route path="services" element={<AdminServices />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="staff" element={<AdminStaff />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>

      <Route
        path="/staff"
        element={
          <ProtectedRoute role="staff">
            <DashboardLayout links={staffLinks} subtitle="Staff" />
          </ProtectedRoute>
        }
      >
        <Route index element={<StaffDashboard />} />
        <Route path="appointments" element={<StaffAppointments />} />
        <Route path="appointments/:id" element={<StaffAppointmentDetail />} />
        <Route path="services" element={<StaffServices />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
