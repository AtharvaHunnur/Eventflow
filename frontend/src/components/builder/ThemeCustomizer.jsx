import Select from '../ui/Select';

const TEMPLATES = [
  {
    key: 'modern_conference',
    name: 'Modern Conference',
    desc: 'High-contrast dark hero, bento highlight cards, and structured timeline agenda.',
  },
  {
    key: 'minimal_professional',
    name: 'Minimal Professional Event',
    desc: 'Editorial serif typography, architectural rules, and calm paper layout.',
  },
];

const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter (Clean UI Sans)' },
  { value: 'Space Grotesk', label: 'Space Grotesk (Geometric)' },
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
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
          Page Template
        </label>
        <div className="space-y-2">
          {TEMPLATES.map((tpl) => {
            const active = page?.template_key === tpl.key;
            return (
              <button
                key={tpl.key}
                type="button"
                onClick={() => onChange({ ...page, template_key: tpl.key })}
                className={`w-full text-left p-3.5 rounded-2xl border transition-colors ${
                  active
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : 'border-stone-200 bg-white hover:border-stone-300'
                }`}
              >
                <p className="text-sm font-bold text-zinc-900">{tpl.name}</p>
                <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{tpl.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <Select
        label="Typography"
        options={FONT_OPTIONS}
        value={theme.font_family || 'Inter'}
        onChange={(e) => updateTheme({ font_family: e.target.value })}
      />

      <div className="space-y-3">
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
          Color Palette
        </label>
        {[
          { key: 'primary_color', label: 'Primary Color', fallback: '#0D6E5B' },
          { key: 'accent_color', label: 'Accent / Dark Ink', fallback: '#18181B' },
          { key: 'background_color', label: 'Page Surface', fallback: '#F7F6F2' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-700">{item.label}</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={theme[item.key] || item.fallback}
                onChange={(e) => updateTheme({ [item.key]: e.target.value.toUpperCase() })}
                className="h-8 w-10 rounded-lg border border-stone-300 cursor-pointer"
              />
              <input
                type="text"
                value={theme[item.key] || item.fallback}
                onChange={(e) => updateTheme({ [item.key]: e.target.value })}
                className="w-24 px-2.5 py-1 text-xs rounded-lg border border-stone-300 font-mono"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
