import Select from '../ui/Select';

const TEMPLATES = [
  {
    key: 'modern_conference',
    name: 'Modern Conference',
    desc: 'Bold gradient hero, vibrant highlight cards, and modern conference aesthetics.',
  },
  {
    key: 'minimal_professional',
    name: 'Minimal Professional Event',
    desc: 'Editorial typography-first layout with structured grid dividers.',
  },
];

const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter (Clean SaaS Sans)' },
  { value: 'Space Grotesk', label: 'Space Grotesk (Modern Geometric)' },
  { value: 'Playfair Display', label: 'Playfair Display (Editorial Serif)' },
];

export default function ThemeCustomizer({ page, onChange }) {
  const theme = page?.theme_config || {};

  const updateTheme = (patch) => {
    onChange({
      ...page,
      theme_config: { ...theme, ...patch },
    });
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-700">Landing Page Template</label>
        <div className="space-y-2">
          {TEMPLATES.map((tpl) => {
            const active = page?.template_key === tpl.key;
            return (
              <button
                key={tpl.key}
                type="button"
                onClick={() => onChange({ ...page, template_key: tpl.key })}
                className={`w-full text-left p-3 rounded-xl border transition-colors ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">{tpl.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">{tpl.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <Select
        label="Typography / Font Family"
        options={FONT_OPTIONS}
        value={theme.font_family || 'Inter'}
        onChange={(e) => updateTheme({ font_family: e.target.value })}
      />

      <div className="space-y-3">
        <label className="block text-sm font-medium text-slate-700">Color Palette</label>
        {[
          { key: 'primary_color', label: 'Primary Color', fallback: '#4F46E5' },
          { key: 'accent_color', label: 'Accent Color', fallback: '#0F172A' },
          { key: 'background_color', label: 'Page Background', fallback: '#F8FAFC' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-600">{item.label}</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={theme[item.key] || item.fallback}
                onChange={(e) => updateTheme({ [item.key]: e.target.value.toUpperCase() })}
                className="h-8 w-10 rounded border border-slate-300 cursor-pointer"
              />
              <input
                type="text"
                value={theme[item.key] || item.fallback}
                onChange={(e) => updateTheme({ [item.key]: e.target.value })}
                className="w-24 px-2 py-1 text-xs rounded border border-slate-300 font-mono"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

