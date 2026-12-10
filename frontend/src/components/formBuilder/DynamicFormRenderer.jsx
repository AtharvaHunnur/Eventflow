import { useState } from 'react';
import Button from '../ui/Button';

/**
 * Validates answers against dynamic RegistrationField definitions on the client side.
 */
export function validateDynamicFormClient(fields, answers, files = {}) {
  const errors = {};

  for (const field of fields) {
    const key = field.field_key;
    const ftype = field.field_type;
    const rules = field.validation_rules || {};

    if (ftype === 'file') {
      const f = files[key];
      if (field.is_required && !f) {
        errors[key] = `${field.label} is required.`;
      } else if (f && f.size > 5 * 1024 * 1024) {
        errors[key] = 'File size must not exceed 5 MB.';
      }
      continue;
    }

    const val = answers[key];

    if (ftype === 'checkbox' && (!field.options || field.options.length === 0)) {
      if (field.is_required && !val) {
        errors[key] = `${field.label} must be checked.`;
      }
      continue;
    }

    const isEmpty =
      val === undefined ||
      val === null ||
      (typeof val === 'string' && !val.trim()) ||
      (Array.isArray(val) && val.length === 0);

    if (isEmpty) {
      if (field.is_required) errors[key] = `${field.label} is required.`;
      continue;
    }

    if (ftype === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim())) {
      errors[key] = `${field.label} must be a valid email address.`;
      continue;
    }

    if (ftype === 'phone') {
      const digits = String(val).replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        errors[key] = `${field.label} must be a valid phone number (7–15 digits).`;
        continue;
      }
    }

    if (ftype === 'number') {
      const num = Number(val);
      if (Number.isNaN(num)) {
        errors[key] = `${field.label} must be a valid number.`;
        continue;
      }
      if (rules.min_value !== undefined && rules.min_value !== '' && num < Number(rules.min_value)) {
        errors[key] = `${field.label} must be at least ${rules.min_value}.`;
        continue;
      }
      if (rules.max_value !== undefined && rules.max_value !== '' && num > Number(rules.max_value)) {
        errors[key] = `${field.label} must be at most ${rules.max_value}.`;
        continue;
      }
      continue;
    }

    const text = String(val).trim();
    if (rules.min_length !== undefined && rules.min_length !== '' && text.length < Number(rules.min_length)) {
      errors[key] = `${field.label} must be at least ${rules.min_length} characters.`;
      continue;
    }
    if (rules.max_length !== undefined && rules.max_length !== '' && text.length > Number(rules.max_length)) {
      errors[key] = `${field.label} must be at most ${rules.max_length} characters.`;
      continue;
    }
    if (rules.regex) {
      try {
        const re = new RegExp(rules.regex);
        if (!re.test(text)) {
          errors[key] = rules.regex_message || `${field.label} format is invalid.`;
        }
      } catch {
        // Ignore malformed preview regex
      }
    }
  }

  return errors;
}

export default function DynamicFormRenderer({
  fields = [],
  submitLabel = 'Submit Registration',
  submitting = false,
  serverErrors = {},
  isPreview = false,
  onSubmit,
  primaryColor = '#0D6E5B',
}) {
  const [answers, setAnswers] = useState({});
  const [files, setFiles] = useState({});
  const [clientErrors, setClientErrors] = useState({});
  const [previewSuccess, setPreviewSuccess] = useState(false);

  const errors = { ...clientErrors, ...serverErrors };

  const setAnswer = (key, value) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setPreviewSuccess(false);
    if (clientErrors[key]) {
      setClientErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleCheckboxToggle = (key, option) => {
    const current = Array.isArray(answers[key]) ? answers[key] : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    setAnswer(key, next);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateDynamicFormClient(fields, answers, files);
    setClientErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    if (isPreview) {
      setPreviewSuccess(true);
      return;
    }
    onSubmit?.({ answers, files });
  };

  const baseInputClass = (hasError) =>
    `block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-4 focus:ring-emerald-700/10 ${
      hasError ? 'border-rose-300 focus:border-rose-500' : 'border-stone-300 focus:border-emerald-700'
    }`;

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
      {previewSuccess && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
          Preview validation passed! All required fields and rules are satisfied.
        </div>
      )}

      {fields.map((field) => {
        const key = field.field_key;
        const err = errors[key];
        const value = answers[key];

        return (
          <div key={field.id || key} className="space-y-1.5">
            {!(field.field_type === 'checkbox' && (!field.options || field.options.length === 0)) && (
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                {field.label}
                {field.is_required && <span className="text-rose-500 ml-0.5">*</span>}
              </label>
            )}

            {field.field_type === 'short_text' && (
              <input
                type="text"
                placeholder={field.placeholder || ''}
                value={value || ''}
                onChange={(e) => setAnswer(key, e.target.value)}
                className={baseInputClass(err)}
              />
            )}

            {field.field_type === 'long_text' && (
              <textarea
                rows={3}
                placeholder={field.placeholder || ''}
                value={value || ''}
                onChange={(e) => setAnswer(key, e.target.value)}
                className={baseInputClass(err)}
              />
            )}

            {field.field_type === 'email' && (
              <input
                type="email"
                placeholder={field.placeholder || 'you@example.com'}
                value={value || ''}
                onChange={(e) => setAnswer(key, e.target.value)}
                className={baseInputClass(err)}
              />
            )}

            {field.field_type === 'phone' && (
              <input
                type="tel"
                placeholder={field.placeholder || '+91 9876543210'}
                value={value || ''}
                onChange={(e) => setAnswer(key, e.target.value)}
                className={baseInputClass(err)}
              />
            )}

            {field.field_type === 'number' && (
              <input
                type="number"
                placeholder={field.placeholder || ''}
                value={value ?? ''}
                onChange={(e) => setAnswer(key, e.target.value)}
                className={baseInputClass(err)}
              />
            )}

            {field.field_type === 'date' && (
              <input
                type="date"
                value={value || ''}
                onChange={(e) => setAnswer(key, e.target.value)}
                className={baseInputClass(err)}
              />
            )}

            {field.field_type === 'dropdown' && (
              <select
                value={value || ''}
                onChange={(e) => setAnswer(key, e.target.value)}
                className={baseInputClass(err)}
              >
                <option value="">Select an option...</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {field.field_type === 'radio' && (
              <div className="space-y-2 pt-1">
                {(field.options || []).map((opt) => (
                  <label key={opt} className="flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer">
                    <input
                      type="radio"
                      name={`field_${key}`}
                      checked={value === opt}
                      onChange={() => setAnswer(key, opt)}
                      className="text-emerald-700 focus:ring-emerald-700 border-stone-300"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {field.field_type === 'checkbox' && field.options && field.options.length > 0 && (
              <div className="space-y-2 pt-1">
                {field.options.map((opt) => {
                  const checked = Array.isArray(value) && value.includes(opt);
                  return (
                    <label key={opt} className="flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleCheckboxToggle(key, opt)}
                        className="rounded text-emerald-700 focus:ring-emerald-700 border-stone-300"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {field.field_type === 'checkbox' && (!field.options || field.options.length === 0) && (
              <label className="flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(value)}
                  onChange={(e) => setAnswer(key, e.target.checked)}
                  className="rounded text-emerald-700 focus:ring-emerald-700 border-stone-300"
                />
                <span>
                  {field.label}
                  {field.is_required && <span className="text-rose-500 ml-0.5">*</span>}
                </span>
              </label>
            )}

            {field.field_type === 'file' && (
              <input
                type="file"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFiles((prev) => ({ ...prev, [key]: f }));
                  if (clientErrors[key]) setClientErrors((prev) => ({ ...prev, [key]: '' }));
                }}
                className="block w-full text-xs text-zinc-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border file:border-stone-300 file:bg-white file:text-xs file:font-semibold hover:file:bg-stone-50"
              />
            )}

            {field.help_text && !err && <p className="text-xs text-zinc-500">{field.help_text}</p>}
            {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
          </div>
        );
      })}

      <div className="pt-2">
        <Button
          type="submit"
          size="lg"
          loading={submitting}
          className="w-full"
          style={primaryColor ? { backgroundColor: primaryColor } : undefined}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
