import { useEffect, useState } from 'react';
import type { Role, UserSearchResult } from '@openlunk/shared';
import { api } from './api';

export function UsernamePicker({ role, onSelect, placeholder = 'Search username', candidates = false }: {
  role?: Role;
  onSelect: (user: UserSearchResult) => void | Promise<void>;
  placeholder?: string;
  candidates?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserSearchResult[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return; }
    let active = true;
    const timer = window.setTimeout(() => {
      void api<UserSearchResult[]>(`/users?q=${encodeURIComponent(query)}${role ? `&role=${role}` : ''}${candidates ? '&candidates=true' : ''}`)
        .then(users => { if (active) setResults(users); })
        .catch(cause => { if (active) setError(String(cause)); });
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [query, role, candidates]);
  return <div className="relative min-w-0 flex-1">
    <label className="sr-only" htmlFor={role ? 'applicant-username-search' : 'global-username-search'}>{placeholder}</label>
    <input id={role ? 'applicant-username-search' : 'global-username-search'} className="field !rounded-full !bg-light-surface-container-low !py-1.5 text-sm" value={query} onChange={event => { setQuery(event.target.value); setError(''); }} placeholder={placeholder} autoComplete="off" />
    {query.trim().length >= 2 && <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-auto rounded-md border border-light-outline-variant bg-white p-1 shadow-card">
      {results.length ? results.map(user => <button type="button" className="flex w-full items-center gap-2 rounded p-2 text-left text-sm hover:bg-light-surface-container-low" key={user.id} onClick={() => { void onSelect(user); setQuery(''); setResults([]); }}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-light-secondary-container text-xs">{user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : user.displayName.slice(0, 2).toUpperCase()}</span>
        <span className="min-w-0"><strong className="block truncate">{user.displayName}</strong><span className="block truncate text-xs text-light-on-surface-variant">@{user.username} · {user.role === 'COMPANY' ? 'Company' : 'Applicant'}{user.appliedRoles?.length ? ` · Applied for ${user.appliedRoles.join(', ')}` : ''}</span></span>
      </button>) : <p className="p-2 text-xs text-light-on-surface-variant">{error || 'No usernames found'}</p>}
    </div>}
  </div>;
}
