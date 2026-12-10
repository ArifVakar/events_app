import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Feedback';
import { TextInput } from '../../components/ui/FormControls';
import { useAuth } from '../../context/AuthContext';
import AuthCard from '../auth/AuthCard';

export default function AdminLogin() {
  const { adminLogin, user, role } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user && role === 'admin') return <Navigate to="/admin" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!values.email || !values.password) return setError('Email and password are required.');
    setLoading(true);
    setError('');
    try {
      await adminLogin(values.email, values.password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title={
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-indigo-600" /> Platform admin
        </span>
      }
      subtitle="Restricted area for the platform owner."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextInput label="Email" name="email" type="email" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
        <TextInput label="Password" name="password" type="password" value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading && <Spinner />} Log in as admin
        </button>
      </form>
    </AuthCard>
  );
}
