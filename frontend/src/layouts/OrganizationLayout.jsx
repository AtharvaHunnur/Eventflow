import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Building2,
  Calendar,
  CalendarDays,
  ChevronDown,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutGrid },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/profile', label: 'Organization', icon: Building2 },
];

export default function OrganizationLayout() {
  const { organization, user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out successfully.');
    navigate('/login');
  };

  const pillClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
      isActive
        ? 'bg-white text-zinc-900 shadow-xs'
        : 'text-zinc-600 hover:text-zinc-900'
    }`;

  return (
    <div className="min-h-screen bg-[#F7F6F2] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#F7F6F2]/90 backdrop-blur-md border-b border-stone-200/90">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              className="md:hidden p-2 rounded-xl bg-white border border-stone-200 text-zinc-700"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <Link to="/dashboard" className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-zinc-900 text-white flex items-center justify-center">
                <Calendar className="h-4 w-4" />
              </div>
              <div className="leading-none">
                <span className="font-extrabold text-zinc-900 tracking-tight text-base block">
                  EventFlow
                </span>
                <span className="text-[10px] font-medium text-emerald-700 tracking-wider uppercase">
                  Studio
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden md:flex items-center bg-stone-200/75 p-1 rounded-full border border-stone-200/80">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} className={pillClass}>
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/events/create"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-zinc-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Event</span>
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white border border-stone-200 hover:border-stone-300 transition-colors shadow-2xs"
              >
                {organization?.logo ? (
                  <img
                    src={organization.logo}
                    alt={organization.name}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[11px] font-bold">
                    {(organization?.name || 'O').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="text-xs font-semibold text-zinc-800 hidden lg:inline max-w-[140px] truncate">
                  {organization?.name || 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-stone-200 shadow-xl py-2 z-20">
                    <div className="px-4 py-2.5 border-b border-stone-100">
                      <p className="text-xs font-bold text-zinc-900 truncate">
                        {organization?.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate">{user?.email}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                    >
                      <UserCircle className="h-4 w-4 text-zinc-400" />
                      Organization Settings
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 text-left"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-stone-200 bg-white px-4 py-3 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold ${
                      isActive ? 'bg-emerald-50 text-emerald-800' : 'text-zinc-600'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        )}
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
