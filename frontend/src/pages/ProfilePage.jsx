import { useEffect, useState } from 'react';
import { Building2, Upload } from 'lucide-react';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { PageLoader } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { parseApiError } from '../utils/errorUtils';

export default function ProfilePage() {
  const { setOrganization } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', description: '' });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    authService
      .getProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setForm({
          name: data.name || '',
          phone: data.phone || '',
          description: data.description || '',
        });
        setLogoPreview(data.logo || '');
      })
      .catch((err) => {
        if (active) setLoadError(parseApiError(err, 'Failed to load organization profile.').message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader message="Loading organization profile..." />;

  if (loadError) {
    return (
      <Card>
        <p className="text-sm text-rose-600">{loadError}</p>
      </Card>
    );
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Organization name must be at least 2 characters.';
    if (form.phone.replace(/\D/g, '').length < 7) next.phone = 'Enter a valid phone number.';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const payload = new FormData();
    payload.append('name', form.name.trim());
    payload.append('phone', form.phone.trim());
    payload.append('description', form.description.trim());
    if (logoFile) payload.append('logo', logoFile);

    setSaving(true);
    try {
      const updated = await authService.updateProfile(payload);
      setProfile(updated);
      setOrganization(updated);
      setLogoFile(null);
      setLogoPreview(updated.logo || logoPreview);
      setErrors({});
      toast.success('Organization profile updated.');
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to update profile.');
      setErrors(parsed.fieldErrors);
      toast.error(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organization Profile</h1>
          <p className="text-sm text-slate-500">
            Manage your public organizer details and branding.
          </p>
        </div>
        <Badge tone={profile?.is_active ? 'success' : 'danger'}>
          {profile?.is_active ? 'Active Account' : 'Deactivated'}
        </Badge>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center gap-5 pb-5 border-b border-slate-100">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt={form.name}
                className="h-16 w-16 rounded-xl object-cover border border-slate-200"
              />
            ) : (
              <div className="h-16 w-16 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Building2 className="h-7 w-7" />
              </div>
            )}
            <div>
              <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>Update Logo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleLogoChange}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-slate-500 mt-1.5">PNG, JPG, WEBP or GIF up to 5 MB.</p>
              {errors.logo && <p className="text-xs text-rose-600 mt-1">{errors.logo}</p>}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Organization Name"
              name="name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              error={errors.name}
            />
            <Input
              label="Phone Number"
              name="phone"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              error={errors.phone}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Account Email"
              name="email"
              value={profile?.email || ''}
              disabled
              helperText="Primary account login email cannot be changed."
            />
            <Input
              label="Organization Slug"
              name="slug"
              value={profile?.slug || ''}
              disabled
            />
          </div>

          <Textarea
            label="Description"
            name="description"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            error={errors.description}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

