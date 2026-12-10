import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/errorUtils';

export default function SignupPage() {
  const { signup, isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    organization_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    description: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, logo: 'Logo file size must not exceed 5 MB.' }));
      return;
    }
    setErrors((prev) => ({ ...prev, logo: '' }));
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const validate = () => {
    const next = {};
    if (form.organization_name.trim().length < 2) {
      next.organization_name = 'Organization name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      next.phone = 'Enter a valid phone number (7–15 digits).';
    }
    if (form.password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (form.password !== form.confirm_password) {
      next.confirm_password = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    const payload = new FormData();
    payload.append('organization_name', form.organization_name.trim());
    payload.append('email', form.email.trim());
    payload.append('phone', form.phone.trim());
    payload.append('password', form.password);
    payload.append('description', form.description.trim());
    if (logoFile) {
      payload.append('logo', logoFile);
    }

    setSubmitting(true);
    try {
      await signup(payload);
      toast.success('Organization account created!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const parsed = parseApiError(err, 'Unable to register organization.');
      setServerError(parsed.message);
      setErrors((prev) => ({ ...prev, ...parsed.fieldErrors }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create organization studio"
      subtitle="Launch branded event microsites and manage attendee registrations."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {serverError}
          </div>
        )}

        <Input
          label="Organization Name"
          name="organization_name"
          required
          placeholder="e.g. TechNova University Club"
          value={form.organization_name}
          onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
          error={errors.organization_name}
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Email Address"
            name="email"
            type="email"
            required
            placeholder="events@org.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            error={errors.email}
          />
          <Input
            label="Phone Number"
            name="phone"
            type="tel"
            required
            placeholder="+91 9876543210"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            error={errors.phone}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Password"
            name="password"
            type="password"
            required
            placeholder="Min. 8 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            error={errors.password}
          />
          <Input
            label="Confirm Password"
            name="confirm_password"
            type="password"
            required
            placeholder="Repeat password"
            value={form.confirm_password}
            onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
            error={errors.confirm_password}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
            Organization Logo <span className="text-zinc-400 font-normal normal-case">(Optional)</span>
          </label>
          <div className="flex items-center gap-4 p-3 rounded-xl bg-stone-50 border border-stone-200">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo preview"
                className="h-12 w-12 rounded-xl object-cover border border-stone-200"
              />
            ) : (
              <div className="h-12 w-12 rounded-xl bg-white border border-dashed border-stone-300 flex items-center justify-center text-zinc-400">
                <Upload className="h-4 w-4" />
              </div>
            )}
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50">
              <span>{logoFile ? 'Change Logo' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleLogoChange}
                className="hidden"
              />
            </label>
          </div>
          {errors.logo && <p className="text-xs font-medium text-rose-600">{errors.logo}</p>}
        </div>

        <Textarea
          label="Organization Description"
          name="description"
          rows={3}
          placeholder="Tell attendees about your organization and the events you host..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          error={errors.description}
        />

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting}>
          Create Organization Account
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-stone-200 text-center text-sm text-zinc-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-emerald-700 hover:text-emerald-800">
          Sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
