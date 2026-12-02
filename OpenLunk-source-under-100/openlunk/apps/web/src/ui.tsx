import type { ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './session';
import { UsernamePicker } from './UsernamePicker';

export function Icon({ name, size = 20, filled = false, className = '' }: {
  name: string; size?: number; filled?: boolean; className?: string;
}) {
  return <span aria-hidden="true" className={`material-symbols-outlined ${className}`} style={{ fontSize: size, fontVariationSettings: filled ? "'FILL' 1" : "'FILL' 0" }}>{name}</span>;
}

export function Avatar({ name, url, className = 'h-11 w-11' }: {
  name: string; url?: string | null; className?: string;
}) {
  return <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-light-outline-variant bg-light-secondary-container font-headline font-semibold text-light-primary ${className}`}>
    {url ? <img src={url} alt={`${name}'s profile picture`} className="h-full w-full object-cover" /> : name.slice(0, 2).toUpperCase()}
  </span>;
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const onInterviewForm = location.pathname === '/company/interviews/new';
  const onFeed = location.pathname === '/feed';
  const onMessages = location.pathname === '/messages';
  const tabs = [
    { to: '/feed', label: 'Discover', icon: 'explore' },
    { to: '/workspace', label: 'Workspace', icon: 'dashboard' },
    { to: '/messages', label: 'Messages', icon: 'chat' },
    ...(user?.role === 'COMPANY' ? [{ to: '/company/interviews/new', label: 'Interviews', icon: 'videocam' }] : []),
    { to: `/profiles/${user?.id}`, label: 'Profile', icon: 'person' },
  ];
  return <div className="min-h-screen bg-light-background text-light-on-surface">
    <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-white">
      <div className="mx-auto flex min-h-14 max-w-[1128px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <NavLink to={user ? '/feed' : '/auth'} className="flex items-center gap-2 no-underline">
          <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-sm bg-white">
            <img src="/openlunk-logo.jpeg" alt="" className="h-full w-full scale-[1.6] object-cover" />
          </span>
          <span className="hidden font-headline text-lg font-semibold text-light-primary sm:inline">OpenLunk</span>
        </NavLink>
        {user && !onInterviewForm && <div className={`order-3 w-full sm:order-none sm:flex-1 ${onFeed || onMessages ? 'sm:max-w-44' : 'sm:max-w-56'}`}><UsernamePicker placeholder={onFeed || onMessages ? 'Find people' : 'Search username'} onSelect={person => navigate(`/profiles/${person.id}`)} /></div>}
        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-3">
          {user ? tabs.map(tab => <NavLink key={tab.to} to={tab.to} className={({ isActive }) =>
            `flex items-center gap-1 rounded-full px-2 py-2 text-xs no-underline transition-colors sm:px-3 sm:text-sm ${isActive ? 'bg-[#b85334]/10 font-semibold text-[#b85334] ring-1 ring-[#b85334]/20' : 'text-light-on-surface-variant hover:bg-light-surface-container-low'}`}>
            <Icon name={tab.icon} size={18} /><span className="hidden sm:inline">{tab.label}</span>
          </NavLink>) : <NavLink to="/auth" className="pill-primary no-underline">Sign in</NavLink>}
        </nav>
        {user && <div className="flex items-center gap-2">
          <NavLink to={`/profiles/${user.id}`} title={`${user.displayName} · ${user.role === 'COMPANY' ? 'Organization' : 'Applicant'}`}>
            <Avatar name={user.displayName} url={user.avatarUrl} className="h-8 w-8 text-xs" />
          </NavLink>
          <button aria-label="Sign out" title="Sign out" className="pill-secondary !p-2" onClick={() => void logout().then(() => navigate('/auth'))}><Icon name="logout" size={18} /></button>
        </div>}
      </div>
    </header>
    <Outlet />
  </div>;
}

export function PageTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>{eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-light-primary">{eyebrow}</p>}
      <h1 className="font-headline text-[30px] font-semibold leading-9">{title}</h1>
    </div>{action}
  </div>;
}
