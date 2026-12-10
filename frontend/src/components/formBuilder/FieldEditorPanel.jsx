import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';

const FIELD_TYPES = [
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

export default function FieldEditorPanel({ field, onSave, saving = false }) {
  const [form, setForm] = useState(null);
  const [newOption, setNewOption] = useState('');

  useEffect(() => {
    if (field) {
      setForm({
        ...field,
        options: field.options || [],
        validation_rules: field.validation_rules || {},
      });
    } else {
      setForm(null);
    }
  }, [field]);

  if (!form) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        Select any form field to edit its label, options, or validation rules.
      </div>
    );
  }

  const needsOptions = ['dropdown', 'radio', 'checkbox'].includes(form.field_type);
  const supportsLength = ['short_text', 'long_text'].includes(form.field_type);
  const isNumber = form.field_type === 'number';
  const rules = form.validation_rules || {};

  const updateRule = (key, value) => {
    setForm((prev) => ({
      ...prev,
      validation_rules: {
        ...prev.validation_rules,
        [key]: value === '' ? undefined : value,
      },
    }));
  };

  const addOption = () => {
    const trimmed = newOption.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, options: [...prev.options, trimmed] }));
    setNewOption('');
  };

  const removeOption = (idx) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      label: form.label,
      field_type: form.field_type,
      placeholder: form.placeholder,
      help_text: form.help_text,
      is_required: form.is_required,
      options: form.options,
      validation_rules: form.validation_rules,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
          Key: {form.field_key}
        </span>
        <h3 className="text-sm font-bold text-slate-900">Edit Field Settings</h3>
      </div>

      <Input
        label="Field Label"
        required
        value={form.label}
        onChange={(e) => setForm({ ...form, label: e.target.value })}
      />

      <Select
        label="Field Type"
        options={FIELD_TYPES}
        value={form.field_type}
        onChange={(e) => setForm({ ...form, field_type: e.target.value })}
      />

      <Input
        label="Placeholder"
        value={form.placeholder || ''}
        onChange={(e) => setForm({ ...form, placeholder: e.target.value })}
      />

      <Input
        label="Help Text"
        value={form.help_text || ''}
        onChange={(e) => setForm({ ...form, help_text: e.target.value })}
      />

      <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={form.is_required}
          onChange={(e) => setForm({ ...form, is_required: e.target.checked })}
          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        Required field
      </label>

      {needsOptions && (
        <div className="space-y-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-xs font-semibold text-slate-700">Selection Options</p>
          <div className="space-y-1.5">
            {form.options.map((opt, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded border border-slate-200 text-xs">
                <span>{opt}</span>
                <button
                  type="button"
                  onClick={() => removeOption(idx)}
                  className="text-rose-500 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add option..."
              value={newOption}
              onChange={(e) => setNewOption(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
            />
            <Button type="button" size="sm" variant="outline" onClick={addOption}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {supportsLength && (
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Min Length"
            type="number"
            min={0}
            value={rules.min_length ?? ''}
            onChange={(e) => updateRule('min_length', e.target.value ? Number(e.target.value) : '')}
          />
          <Input
            label="Max Length"
            type="number"
            min={1}
            value={rules.max_length ?? ''}
            onChange={(e) => updateRule('max_length', e.target.value ? Number(e.target.value) : '')}
          />
        </div>
      )}

      {isNumber && (
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Min Value"
            type="number"
            value={rules.min_value ?? ''}
            onChange={(e) => updateRule('min_value', e.target.value ? Number(e.target.value) : '')}
          />
          <Input
            label="Max Value"
            type="number"
            value={rules.max_value ?? ''}
            onChange={(e) => updateRule('max_value', e.target.value ? Number(e.target.value) : '')}
          />
        </div>
      )}

      {supportsLength && (
        <div className="space-y-2">
          <Input
            label="Custom Regex Pattern (Optional)"
            placeholder="e.g. ^[A-Z0-9]+$"
            value={rules.regex || ''}
            onChange={(e) => updateRule('regex', e.target.value)}
          />
          <Input
            label="Custom Validation Message"
            placeholder="Shown when regex fails"
            value={rules.regex_message || ''}
            onChange={(e) => updateRule('regex_message', e.target.value)}
          />
        </div>
      )}

      <Button type="submit" className="w-full" loading={saving}>
        Save Field Changes
      </Button>
    </form>
  );
}

