import { CalendarHeart } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 font-bold text-gray-900">
      <span className="rounded-lg bg-indigo-600 p-1.5 text-white">
        <CalendarHeart className="h-5 w-5" />
      </span>
      EventHive
    </Link>
  );
}
