import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F7F6F2] bg-dot-grid flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-10 text-center max-w-md w-full">
        <p className="font-mono text-xs font-bold text-emerald-700 uppercase tracking-widest">
          Error 404
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-zinc-900">Page not found</h1>
        <p className="mt-2 text-sm text-zinc-600">
          The page you requested does not exist or may have been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
