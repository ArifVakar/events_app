import { Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminLogin from './pages/admin/AdminLogin';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import CreateEvent from './pages/dashboard/CreateEvent';
import Dashboard from './pages/dashboard/Dashboard';
import EventsList from './pages/dashboard/EventsList';
import EditDetails from './pages/event/EditDetails';
import EventLayout from './pages/event/EventLayout';
import FormBuilder from './pages/event/FormBuilder';
import LandingBuilder from './pages/event/LandingBuilder';
import Overview from './pages/event/Overview';
import Participants from './pages/event/Participants';
import Preview from './pages/event/Preview';
import Settings from './pages/event/Settings';
import Tickets from './pages/event/Tickets';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import PublicEvent from './pages/public/PublicEvent';
import TicketPage from './pages/public/TicketPage';

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/event/:slug" element={<PublicEvent />} />
      <Route path="/ticket/:registrationId" element={<TicketPage />} />

      {/* Organization */}
      <Route element={<ProtectedRoute role="org" />}>
        <Route path="/dashboard/events/:id/preview" element={<Preview />} />
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/events" element={<EventsList />} />
          <Route path="/dashboard/events/new" element={<CreateEvent />} />
          <Route path="/dashboard/events/:id" element={<EventLayout />}>
            <Route index element={<Overview />} />
            <Route path="landing" element={<LandingBuilder />} />
            <Route path="form" element={<FormBuilder />} />
            <Route path="tickets" element={<Tickets />} />
            <Route path="participants" element={<Participants />} />
            <Route path="details" element={<EditDetails />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
      </Route>

      {/* Platform admin */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
