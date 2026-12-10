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

  if (loading) return <PageLoader message="Loading organization settings..." />;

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
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-900">Organization Settings</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Configure your organizer identity shown across public event pages and passes.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-4 space-y-4">
          <div className="flex flex-col items-center text-center space-y-3">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt={form.name}
                className="h-24 w-24 rounded-2xl object-cover border border-stone-200"
              />
            ) : (
              <div className="h-24 w-24 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center">
                <Building2 className="h-9 w-9" />
              </div>
            )}

            <div>
              <h2 className="font-bold text-zinc-900 text-lg">{form.name || profile?.name}</h2>
              <p className="text-xs font-mono text-zinc-500 mt-0.5">@{profile?.slug}</p>
            </div>

            <Badge tone={profile?.is_active ? 'success' : 'danger'} dot>
              {profile?.is_active ? 'Verified Active Tenant' : 'Deactivated'}
            </Badge>

            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50">
              <Upload className="h-3.5 w-3.5" />
              <span>Change Brand Logo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleLogoChange}
                className="hidden"
              />
            </label>
            {errors.logo && <p className="text-xs text-rose-600">{errors.logo}</p>}
          </div>
        </Card>

        <Card className="lg:col-span-8">
          <form onSubmit={handleSubmit} className="space-y-4">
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
                helperText="Login email is locked to this organization."
              />
              <Input label="Tenant Slug" name="slug" value={profile?.slug || ''} disabled />
            </div>

            <Textarea
              label="Organization Bio / Description"
              name="description"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              error={errors.description}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" loading={saving}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
