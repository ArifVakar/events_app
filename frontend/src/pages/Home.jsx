import { BarChart3, LayoutTemplate, ListChecks, QrCode, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '../components/layout/Logo';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: LayoutTemplate, title: 'Landing page builder', text: 'Pick a template, add sections, change colors and fonts - no code.' },
  { icon: ListChecks, title: 'Custom registration forms', text: 'Choose exactly what to ask: text, dropdowns, checkboxes, files and more.' },
  { icon: Ticket, title: 'Ticket categories', text: 'General, Student, VIP... with seat limits and registration dates.' },
  { icon: QrCode, title: 'QR tickets & emails', text: 'Every participant gets a confirmation email and a downloadable QR ticket.' },
  { icon: Users, title: 'Participant management', text: 'Search, filter and export your participants to CSV.' },
  { icon: BarChart3, title: 'Live stats', text: 'Registrations per ticket, seats left and a daily chart.' },
];

export default function Home() {
  const { user, role } = useAuth();
  const dashboardLink = role === 'admin' ? '/admin' : '/dashboard';

  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          {user ? (
            <Link to={dashboardLink} className="btn-primary">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Log in
              </Link>
              <Link to="/signup" className="btn-primary">
                Sign up free
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-5 py-16 text-center sm:py-24">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">Free events, zero hassle</span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-6xl">
          Create events people <span className="text-indigo-600">love to join</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600">
          Build a beautiful event page, collect registrations with your own form, and manage every participant from
          one dashboard.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to={user ? dashboardLink : '/signup'} className="btn-primary px-6 py-3 text-base">
            {user ? 'Open dashboard' : 'Create your first event'}
          </Link>
          <Link to="/event/techfest-2027" className="btn-secondary px-6 py-3 text-base">
            See a sample event
          </Link>
        </div>
      </section>

      <section className="bg-gray-50 py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6">
              <Icon className="h-8 w-8 text-indigo-600" />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-gray-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="py-8 text-center text-sm text-gray-500">
        EventHive &middot; <Link to="/admin/login" className="hover:underline">Admin</Link>
      </footer>
    </div>
  );
}
