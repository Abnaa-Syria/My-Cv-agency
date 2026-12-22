import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { HambergerMenu, LogoutCurve, CloseCircle } from 'iconsax-react';
import { useAuth } from '../auth.jsx';
import { Avatar, cx } from '../ui/core.jsx';
import { config } from '../../config.js';

/** Sidebar layout. Nav items without permission are hidden (the API enforces it anyway). */
export function AppShell() {
  const { user, can, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => setOpen(false), [location.pathname]);

  const groups = config.nav
    .map((g) => ({ ...g, items: g.items.filter((i) => (!i.permission || can(i.permission)) && (!i.agencyType || i.agencyType === user?.agency?.type)) }))
    .filter((g) => g.items.length);

  const sidebar = (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="flex h-20 items-center gap-3 px-6">
        <img src="/logo-mark.svg" alt="" className="size-9" />
        <div className="leading-tight">
          <p className="text-[17px] font-bold tracking-tight">MyCV</p>
          <p className="text-[11px] font-medium text-[#A9ADD0]">{config.appLabel}</p>
        </div>
      </div>
      {user?.agency && (
        <div className="mx-3 mb-1 rounded-xl bg-white/5 px-3 py-2.5">
          <p className="truncate text-sm font-semibold text-white">{user.agency.name}</p>
          <p className="truncate text-[11px] text-[#A9ADD0]">
            {user.agency.type === 'SUPPLY' ? 'Supply agency' : 'Receiving agency'}
            {user.agency.country && ` · ${user.agency.country}`}
          </p>
        </div>
      )}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-[#7d82ad] uppercase">{g.label}</p>
            <div className="space-y-0.5">
              {g.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive ? 'bg-white/10 text-white' : 'text-[#b9bde0] hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon size={20} color="currentColor" variant={isActive ? 'Bulk' : 'Linear'} className={isActive ? 'text-violet' : ''} />
                      {item.label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button
          onClick={() => navigate('/profile')}
          className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white/5 cursor-pointer"
        >
          <Avatar name={user?.fullName} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{user?.fullName}</span>
            <span className="block truncate text-xs text-[#A9ADD0]">{user?.isOwner ? 'Owner' : user?.role?.name}</span>
          </span>
        </button>
        <button
          onClick={logout}
          className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#b9bde0] hover:bg-white/5 hover:text-white cursor-pointer"
        >
          <LogoutCurve size={20} color="currentColor" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72">{sidebar}</aside>
          <button onClick={() => setOpen(false)} className="absolute top-5 left-[300px] text-white cursor-pointer" aria-label="Close menu">
            <CloseCircle size={28} color="currentColor" />
          </button>
        </div>
      )}
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="text-ink cursor-pointer">
          <HambergerMenu size={24} color="currentColor" />
        </button>
        <img src="/logo-mark.svg" alt="" className="size-7" />
        <span className="font-bold">MyCV</span>
      </header>
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        <Outlet />
      </main>
    </div>
  );
}
