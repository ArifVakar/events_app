import { ImagePlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorDetails, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Feedback';
import { TextArea, TextInput } from '../../components/ui/FormControls';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail, isValidPhone } from '../../lib/formValidation';
import AuthCard from './AuthCard';

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Organization name is required.';
  if (!isValidEmail(v.email)) e.email = 'Please enter a valid email address.';
  if (!isValidPhone(v.phone)) e.phone = 'Please enter a valid phone number (7-15 digits).';
  if (v.password.length < 8) e.password = 'Password must be at least 8 characters.';
  else if (!/[A-Za-z]/.test(v.password) || !/\d/.test(v.password)) e.password = 'Use at least one letter and one number.';
  if (v.confirmPassword !== v.password) e.confirmPassword = 'Passwords do not match.';
  return e;
}

export default function Signup() {
  const { signup, user, role } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '', description: '' });
  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  // Free the temporary preview URL when it changes
  useEffect(() => () => logoPreview && URL.revokeObjectURL(logoPreview), [logoPreview]);

  if (user && role === 'org') return <Navigate to="/dashboard" replace />;

  const onChange = (e) => {
    setValues({ ...values, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  function onLogo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image.');
    if (file.size > 5 * 1024 * 1024) return toast.error('Logo must be smaller than 5 MB.');
    setLogo(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    // multipart because of the logo file
    const formData = new FormData();
    ['name', 'email', 'phone', 'password', 'description'].forEach((key) => formData.append(key, values[key]));
    if (logo) formData.append('logo', logo);

    setLoading(true);
    setFormError('');
    try {
      await signup(formData);
      toast.success('Welcome to EventHive!');
      navigate('/dashboard');
    } catch (err) {
      setErrors(getErrorDetails(err));
      setFormError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Create your organization"
      subtitle="Start creating events in minutes. It's free."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-center gap-4">
          <label className="flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 text-gray-400 hover:bg-gray-100">
            {logoPreview ? <img src={logoPreview} alt="Logo preview" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6" />}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onLogo} />
          </label>
          <div className="text-sm">
            <p className="font-medium text-gray-700">Organization logo</p>
            <p className="text-gray-500">Optional. PNG, JPG or WEBP, max 5 MB.</p>
          </div>
        </div>
        <TextInput label="Organization name" name="name" required value={values.name} onChange={onChange} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Email" name="email" type="email" required autoComplete="email" value={values.email} onChange={onChange} error={errors.email} />
          <TextInput label="Phone" name="phone" type="tel" required placeholder="+91 98765 43210" value={values.phone} onChange={onChange} error={errors.phone} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Password" name="password" type="password" required autoComplete="new-password" value={values.password} onChange={onChange} error={errors.password} hint="8+ characters, a letter and a number" />
          <TextInput label="Confirm password" name="confirmPassword" type="password" required autoComplete="new-password" value={values.confirmPassword} onChange={onChange} error={errors.confirmPassword} />
        </div>
        <TextArea label="Description" name="description" rows={3} placeholder="Tell participants about your organization" value={values.description} onChange={onChange} error={errors.description} />
        {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading && <Spinner />} Create account
        </button>
      </form>
    </AuthCard>
  );
}
