import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { adminService } from '../services/adminService';
import { parseApiError } from '../utils/errorUtils';

export default function AdminOrganizationsPage() {
  const toast = useToast();
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [confirmOrg, setConfirmOrg] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadOrgs = async () => {
    setLoading(true);
    try {
      const data = await adminService.listOrganizations({ search: search.trim() || undefined });
      setOrgs(data);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load organizations.').message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrgs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleConfirm = async () => {
    if (!confirmOrg) return;
    setUpdating(true);
    try {
      const updated = await adminService.toggleOrganizationStatus(
        confirmOrg.id,
        !confirmOrg.is_active
      );
      setOrgs((prev) =>
        prev.map((o) => (o.id === updated.id ? { ...o, is_active: updated.is_active } : o))
      );
      toast.success(
        updated.is_active ? `${updated.name} activated.` : `${updated.name} deactivated.`
      );
      setConfirmOrg(null);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to update organization status.').message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <PageLoader message="Loading organizations..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Registered Organizations</h1>
        <p className="text-sm text-slate-500 mt-1">
          Activate or deactivate organizer accounts across the platform.
        </p>
      </div>

      <Card padding="p-4" className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadOrgs();
          }}
          className="flex gap-2 max-w-md"
        >
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search organization name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-mono uppercase text-zinc-500 bg-stone-50">
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Events</th>
                <th className="py-3 px-4">Registrations</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {orgs.map((org) => (
                <tr key={org.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-900">{org.name}</td>
                  <td className="py-3 px-4 text-slate-600">{org.email}</td>
                  <td className="py-3 px-4">{org.events_count}</td>
                  <td className="py-3 px-4">{org.registrations_count}</td>
                  <td className="py-3 px-4">
                    <Badge tone={org.is_active ? 'success' : 'danger'}>
                      {org.is_active ? 'Active' : 'Deactivated'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button
                      size="sm"
                      variant={org.is_active ? 'danger' : 'outline'}
                      onClick={() => setConfirmOrg(org)}
                    >
                      {org.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(confirmOrg)}
        title={confirmOrg?.is_active ? 'Deactivate Organization' : 'Activate Organization'}
        message={
          confirmOrg?.is_active
            ? `Deactivating "${confirmOrg?.name}" blocks its login and hides its public events.`
            : `Restore access for "${confirmOrg?.name}"?`
        }
        confirmLabel={confirmOrg?.is_active ? 'Deactivate' : 'Activate'}
        variant={confirmOrg?.is_active ? 'danger' : 'primary'}
        loading={updating}
        onConfirm={handleToggleConfirm}
        onCancel={() => setConfirmOrg(null)}
      />
    </div>
  );
}

