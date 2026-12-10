import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/errorUtils';

export default function AdminLoginPage() {
  const { adminLogin, isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSubmitting(true);
    try {
      await adminLogin({ email: form.email.trim(), password: form.password });
      toast.success('Signed in to Admin Console.');
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(parseApiError(err, 'Invalid administrator credentials.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col justify-between p-6">
      <div className="max-w-5xl w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to EventFlow
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto bg-white rounded-3xl shadow-2xl p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-7">
          <div className="h-11 w-11 rounded-2xl bg-emerald-700 text-white flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-zinc-900">Admin Console</h1>
            <p className="text-xs text-zinc-500">Platform staff authentication</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {serverError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          )}

          <Input
            label="Admin Email"
            type="email"
            required
            placeholder="admin@eventflow.org"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label="Password"
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />

          <Button type="submit" variant="accent" size="lg" className="w-full" loading={submitting}>
            Sign In as Administrator
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-stone-200 text-center text-xs text-zinc-500">
          <Link to="/login" className="font-semibold text-zinc-800 hover:text-emerald-700">
            Switch to Organization Sign In
          </Link>
        </div>
      </div>

      <div className="text-center text-xs text-zinc-600">EventFlow Moderation &amp; Governance</div>
    </div>
  );
}
