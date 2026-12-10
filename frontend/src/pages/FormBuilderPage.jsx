import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import EventWorkspaceLayout from '../layouts/EventWorkspaceLayout';
import DynamicFormRenderer from '../components/formBuilder/DynamicFormRenderer';
import FieldEditorPanel from '../components/formBuilder/FieldEditorPanel';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { eventService } from '../services/eventService';
import { formBuilderService } from '../services/formBuilderService';
import { parseApiError } from '../utils/errorUtils';

const CUSTOM_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload' },
];

function SortableFieldItem({
  field,
  index,
  total,
  isSelected,
  onSelect,
  onMove,
  onToggleRequired,
  onDelete,
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: field.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onSelect(field.id)}
      className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-colors ${
        isSelected
          ? 'bg-emerald-50/70 border-emerald-600/50'
          : 'bg-white border-stone-200 hover:border-stone-300'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="p-1 text-slate-400 hover:text-slate-600 cursor-grab"
        aria-label="Drag field"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-slate-900 truncate">{field.label}</p>
          {field.is_required && <Badge tone="info">Required</Badge>}
        </div>
        <p className="text-[11px] text-slate-500">
          {field.field_type} &middot; <code>{field.field_key}</code>
        </p>
      </div>

      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => onToggleRequired(field)}
          className="px-2 py-1 rounded text-[11px] font-medium border border-slate-200 hover:bg-slate-50 text-slate-600"
        >
          {field.is_required ? 'Optional' : 'Require'}
        </button>
        <button
          type="button"
          onClick={() => onMove(index, -1)}
          disabled={index === 0}
          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove(index, 1)}
          disabled={index === total - 1}
          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(field.id)}
          className="p-1 text-slate-400 hover:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function FormBuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [fields, setFields] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [customType, setCustomType] = useState('short_text');
  const [customLabel, setCustomLabel] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingField, setSavingField] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    Promise.all([
      eventService.getEvent(id),
      formBuilderService.listFields(id),
      formBuilderService.getCatalog(id),
    ])
      .then(([evData, fieldsData, catalogData]) => {
        setEvent(evData);
        setFields(fieldsData);
        setCatalog(catalogData);
        setSelectedId(fieldsData[0]?.id || null);
      })
      .catch((err) => {
        toast.error(parseApiError(err, 'Failed to load form builder.').message);
        navigate('/events');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <PageLoader message="Loading registration form builder..." />;
  if (!event) return null;

  const selectedField = fields.find((f) => f.id === selectedId) || null;
  const activeKeys = new Set(fields.map((f) => f.field_key));

  const handleAddPredefined = async (preset) => {
    try {
      const created = await formBuilderService.createField(id, preset);
      setFields((prev) => [...prev, created]);
      setSelectedId(created.id);
      toast.success(`Added "${created.label}".`);
    } catch (err) {
      toast.error(parseApiError(err, 'Could not add predefined field.').message);
    }
  };

  const handleAddCustom = async (e) => {
    e.preventDefault();
    const label = customLabel.trim() || `Custom ${customType.replace('_', ' ')}`;
    const needsOpts = customType === 'dropdown' || customType === 'radio';
    try {
      const created = await formBuilderService.createField(id, {
        label,
        field_type: customType,
        is_required: false,
        is_predefined: false,
        options: needsOpts ? ['Option 1', 'Option 2'] : [],
      });
      setFields((prev) => [...prev, created]);
      setSelectedId(created.id);
      setCustomLabel('');
      toast.success(`Added "${created.label}".`);
    } catch (err) {
      toast.error(parseApiError(err, 'Could not create custom field.').message);
    }
  };

  const handleSaveField = async (payload) => {
    if (!selectedField) return;
    setSavingField(true);
    try {
      const updated = await formBuilderService.updateField(id, selectedField.id, payload);
      setFields((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
      toast.success('Field updated.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to update field.').message);
    } finally {
      setSavingField(false);
    }
  };

  const handleToggleRequired = async (field) => {
    try {
      const updated = await formBuilderService.updateField(id, field.id, {
        is_required: !field.is_required,
      });
      setFields((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to update requirement.').message);
    }
  };

  const persistReorder = async (nextFields) => {
    setFields(nextFields);
    try {
      const saved = await formBuilderService.reorderFields(
        id,
        nextFields.map((f) => f.id)
      );
      setFields(saved);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to save field order.').message);
    }
  };

  const handleDragEnd = (e) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = fields.findIndex((f) => f.id === active.id);
    const newIdx = fields.findIndex((f) => f.id === over.id);
    if (oldIdx !== -1 && newIdx !== -1) {
      persistReorder(arrayMove(fields, oldIdx, newIdx));
    }
  };

  const handleMove = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    persistReorder(arrayMove(fields, index, target));
  };

  const handleDeleteField = async () => {
    if (!deleteTargetId) return;
    try {
      await formBuilderService.deleteField(id, deleteTargetId);
      setFields((prev) => prev.filter((f) => f.id !== deleteTargetId));
      if (selectedId === deleteTargetId) setSelectedId(null);
      setDeleteTargetId(null);
      toast.success('Field removed.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete field.').message);
    }
  };

  const handlePublishToggle = async () => {
    setActionLoading(true);
    try {
      const updated =
        event.status === 'published'
          ? await eventService.unpublishEvent(event.id)
          : await eventService.publishEvent(event.id);
      setEvent(updated);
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
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5">
          <Card padding="p-4" className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Predefined Fields</h2>
            <p className="text-xs text-slate-500">One-click presets for participant forms.</p>
            <div className="flex flex-wrap gap-1.5">
              {catalog.map((preset) => {
                const alreadyAdded = activeKeys.has(preset.field_key);
                return (
                  <button
                    key={preset.field_key}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => handleAddPredefined(preset)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      alreadyAdded
                        ? 'bg-stone-100 text-zinc-400 border-stone-200 cursor-not-allowed'
                        : 'bg-white text-zinc-700 border-stone-300 hover:border-emerald-600 hover:text-emerald-800'
                    }`}
                  >
                    + {preset.label}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card padding="p-4" className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Add Custom Field</h2>
            <form onSubmit={handleAddCustom} className="space-y-2.5">
              <input
                type="text"
                placeholder="Field label (e.g. GitHub Profile)"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                >
                  {CUSTOM_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <Button type="submit" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </form>
          </Card>

          <Card padding="p-4">
            <FieldEditorPanel
              field={selectedField}
              onSave={handleSaveField}
              saving={savingField}
            />
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-3">
          <Card padding="p-4" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Form Structure ({fields.length} fields)
              </h2>
              <span className="text-[11px] text-slate-500">Drag or use arrows</span>
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={fields.map((f) => f.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {fields.map((field, idx) => (
                    <SortableFieldItem
                      key={field.id}
                      field={field}
                      index={idx}
                      total={fields.length}
                      isSelected={field.id === selectedId}
                      onSelect={setSelectedId}
                      onMove={handleMove}
                      onToggleRequired={handleToggleRequired}
                      onDelete={(fid) => setDeleteTargetId(fid)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card className="space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Live Form Preview</h2>
              <p className="text-xs text-slate-500">
                Renders dynamically from Django field definitions. Try testing validation below.
              </p>
            </div>
            <DynamicFormRenderer
              fields={fields}
              submitLabel="Test Validation"
              isPreview
            />
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Remove Form Field"
        message="Remove this field from the registration form? Existing submissions retain historical answers."
        confirmLabel="Remove Field"
        onConfirm={handleDeleteField}
        onCancel={() => setDeleteTargetId(null)}
      />
    </EventWorkspaceLayout>
  );
}

