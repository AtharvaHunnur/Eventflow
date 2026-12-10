import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Monitor, Smartphone, Plus, RotateCcw, Save, Palette, Layers, SlidersHorizontal } from 'lucide-react';
import EventWorkspaceLayout from '../layouts/EventWorkspaceLayout';
import SortableSectionList from '../components/builder/SortableSectionList';
import SectionEditorPanel from '../components/builder/SectionEditorPanel';
import ThemeCustomizer from '../components/builder/ThemeCustomizer';
import LandingPageRenderer from '../components/templates/LandingPageRenderer';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { builderService } from '../services/builderService';
import { eventService } from '../services/eventService';
import { parseApiError } from '../utils/errorUtils';

const SECTION_TYPES = [
  { value: 'hero', label: 'Hero Banner' },
  { value: 'about', label: 'About the Event' },
  { value: 'highlights', label: 'Event Highlights' },
  { value: 'schedule', label: 'Event Schedule' },
  { value: 'speakers', label: 'Speakers / Guests' },
  { value: 'sponsors', label: 'Sponsors' },
  { value: 'venue', label: 'Venue Details' },
  { value: 'faq', label: 'FAQs' },
  { value: 'contact', label: 'Contact Information' },
];

export default function LandingPageBuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [page, setPage] = useState(null);
  const [sections, setSections] = useState([]);
  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const [activePanelTab, setActivePanelTab] = useState('sections');
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [newSectionType, setNewSectionType] = useState('highlights');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const loadBuilderData = async (showToast = false) => {
    setLoading(true);
    try {
      const data = await builderService.getPage(id);
      setEvent(data.event);
      setPage(data.page);
      setSections(data.sections);
      setSelectedSectionId(data.sections[0]?.id || null);
      setIsDirty(false);
      if (showToast) toast.info('Restored last saved landing page configuration.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load landing page builder.').message);
      navigate('/events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuilderData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <PageLoader message="Loading Page Studio..." />;
  if (!event || !page) return null;

  const selectedSection = sections.find((s) => s.id === selectedSectionId) || null;

  const handleSaveChanges = async () => {
    setSaving(true);
    try {
      const res = await builderService.savePage(id, {
        template_key: page.template_key,
        theme_config: page.theme_config,
        sections,
      });
      setEvent(res.event);
      setPage(res.page);
      setSections(res.sections);
      setIsDirty(false);
      toast.success('Landing page saved.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to save landing page.').message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSection = async () => {
    try {
      const created = await builderService.addSection(id, { section_type: newSectionType });
      setSections((prev) => [...prev, created]);
      setSelectedSectionId(created.id);
      setActivePanelTab('editor');
      toast.success('Section added.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to add section.').message);
    }
  };

  const handleDeleteSection = async () => {
    if (!deleteTargetId) return;
    try {
      await builderService.deleteSection(id, deleteTargetId);
      setSections((prev) => prev.filter((s) => s.id !== deleteTargetId));
      if (selectedSectionId === deleteTargetId) {
        setSelectedSectionId(null);
      }
      setDeleteTargetId(null);
      toast.success('Section removed.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete section.').message);
    }
  };

  const handleSectionUpdate = (updated) => {
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setIsDirty(true);
  };

  const handleToggleVisibility = (sectionId) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, is_visible: !s.is_visible } : s))
    );
    setIsDirty(true);
  };

  const handleReorder = (newOrder) => {
    setSections(newOrder.map((s, idx) => ({ ...s, display_order: idx })));
    setIsDirty(true);
  };

  const handlePublishToggle = async () => {
    setActionLoading(true);
    try {
      const updated =
        event.status === 'published'
          ? await eventService.unpublishEvent(event.id)
          : await eventService.publishEvent(event.id);
      setEvent(updated);
      toast.success(updated.status === 'published' ? 'Event published!' : 'Event unpublished.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to update publish status.').message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRegistrationToggle = async () => {
    setActionLoading(true);
    try {
      const updated = event.registrations_open
        ? await eventService.closeRegistrations(event.id)
        : await eventService.reopenRegistrations(event.id);
      setEvent(updated);
      toast.success(updated.registrations_open ? 'Registrations reopened.' : 'Registrations closed.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to update registrations status.').message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <EventWorkspaceLayout
      event={event}
      onPublishToggle={handlePublishToggle}
      onRegistrationToggle={handleRegistrationToggle}
      actionLoading={actionLoading}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-bold text-zinc-900">Landing Page Studio</span>
          {isDirty && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Unsaved edits
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-stone-200 p-1 bg-stone-100">
            <button
              type="button"
              onClick={() => setPreviewDevice('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                previewDevice === 'desktop' ? 'bg-white shadow-2xs text-zinc-900' : 'text-zinc-500'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                previewDevice === 'mobile' ? 'bg-white shadow-2xs text-zinc-900' : 'text-zinc-500'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => loadBuilderData(true)}
            disabled={saving}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Saved
          </Button>
          <Button variant="accent" size="sm" onClick={handleSaveChanges} loading={saving}>
            <Save className="h-3.5 w-3.5" />
            Save Page
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <Card padding="p-4" className="lg:col-span-4 space-y-4">
          <div className="grid grid-cols-3 gap-1 bg-stone-100 p-1 rounded-xl">
            {[
              { key: 'sections', label: 'Sections', icon: Layers },
              { key: 'editor', label: 'Inspector', icon: SlidersHorizontal },
              { key: 'theme', label: 'Style', icon: Palette },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActivePanelTab(tab.key)}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                    activePanelTab === tab.key
                      ? 'bg-white text-zinc-900 shadow-2xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activePanelTab === 'sections' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <select
                  value={newSectionType}
                  onChange={(e) => setNewSectionType(e.target.value)}
                  className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs bg-white font-medium"
                >
                  {SECTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <Button size="sm" variant="outline" onClick={handleAddSection}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>

              <SortableSectionList
                sections={sections}
                selectedId={selectedSectionId}
                onSelect={(secId) => {
                  setSelectedSectionId(secId);
                  setActivePanelTab('editor');
                }}
                onReorder={handleReorder}
                onToggleVisibility={handleToggleVisibility}
                onDelete={(secId) => setDeleteTargetId(secId)}
              />
            </div>
          )}

          {activePanelTab === 'editor' && (
            <SectionEditorPanel
              eventId={event.id}
              section={selectedSection}
              onChange={handleSectionUpdate}
            />
          )}

          {activePanelTab === 'theme' && (
            <ThemeCustomizer
              page={page}
              onChange={(updatedPage) => {
                setPage(updatedPage);
                setIsDirty(true);
              }}
            />
          )}
        </Card>

        <div className="lg:col-span-8">
          <div className="bg-stone-200/80 bg-dot-grid rounded-3xl border border-stone-300 p-3 sm:p-5 overflow-hidden">
            <div
              className={`mx-auto bg-white rounded-2xl overflow-hidden shadow-2xl border border-stone-200 transition-all ${
                previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full'
              }`}
            >
              <div className="bg-stone-100 border-b border-stone-200 px-4 py-2.5 flex items-center gap-2 text-[11px] text-zinc-500">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="ml-2 truncate font-mono text-zinc-600">/event/{event.slug}</span>
              </div>
              <div className="max-h-[75vh] overflow-y-auto">
                <LandingPageRenderer
                  event={event}
                  page={page}
                  sections={sections}
                  isPreview
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Delete Section"
        message="Are you sure you want to remove this section from the landing page?"
        confirmLabel="Remove Section"
        onConfirm={handleDeleteSection}
        onCancel={() => setDeleteTargetId(null)}
      />
    </EventWorkspaceLayout>
  );
}
