export default function Card({ children, className = '', padding = 'p-6' }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-stone-200/90 shadow-[0_1px_3px_rgba(24,24,27,0.04)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}
