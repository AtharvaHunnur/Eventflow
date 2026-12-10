import { Link, Outlet } from 'react-router-dom';
import { ArrowUpRight, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <header className="sticky top-0 z-20 bg-[#F7F6F2]/90 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-zinc-900 text-white flex items-center justify-center">
              <Calendar className="h-4 w-4" />
            </div>
            <span className="font-extrabold text-zinc-900 text-lg tracking-tight">EventFlow</span>
          </Link>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                to={user?.role === 'admin' ? '/admin' : '/dashboard'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
              >
                Open Studio
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-xs font-semibold text-zinc-700 hover:bg-stone-200/70 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-xs"
                >
                  Start Free
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-stone-200 py-7">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <p className="font-medium text-zinc-700">
            EventFlow &mdash; Event Publishing &amp; Registration Studio
          </p>
          <div className="flex items-center gap-5">
            <Link to="/event/techfest-2027" className="hover:text-emerald-700 font-medium">
              Live Demo Event
            </Link>
            <Link to="/admin/login" className="hover:text-emerald-700 font-medium">
              Admin Console
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
