export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="text-center py-12 px-6 bg-stone-50/70 rounded-2xl border border-dashed border-stone-300">
      {Icon && (
        <div className="mx-auto h-12 w-12 rounded-2xl bg-white border border-stone-200 text-zinc-600 flex items-center justify-center mb-4 shadow-xs">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-base font-bold text-zinc-900">{title}</h3>
      {description && <p className="mt-1 text-sm text-zinc-500 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
