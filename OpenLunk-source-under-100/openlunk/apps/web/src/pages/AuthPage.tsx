import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Role, User } from '@openlunk/shared';
import { api, json } from '../api';
import { useAuth } from '../session';
import { Icon } from '../ui';

const demo = {
  APPLICANT: { email: 'maya@example.test', password: 'OpenLunkDemo2026!' },
  COMPANY: { email: 'team@linearity.example.test', password: 'OpenLunkDemo2026!' },
} as const;

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<Role | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();

  function signedIn(user: User) {
    setUser(user);
    navigate(user.role === 'APPLICANT' ? '/workspace' : '/feed');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === 'register' && !role) { setError('Choose Applicant or Company before creating your account.'); return; }
    setBusy(true); setError('');
    try {
      const payload = mode === 'register' ? { displayName, role, username, email, password } : { identifier, password };
      signedIn(await api<User>(`/auth/${mode}`, { method: 'POST', body: json(payload) }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in');
    } finally { setBusy(false); }
  }

  async function useDemo(nextRole: Role) {
    setBusy(true); setError('');
    try {
      signedIn(await api<User>('/auth/login', { method: 'POST', body: json(demo[nextRole]) }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Demo login is unavailable');
    } finally { setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-light-surface-container-low p-4">
    <div className="grid w-full max-w-4xl overflow-hidden rounded-xl border border-light-outline-variant bg-white shadow-card md:grid-cols-2">
      <section className="bg-light-primary p-8 text-white md:p-12">
        <div className="mb-12 flex items-center gap-3 font-headline text-2xl">
          <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-sm bg-white"><img src="/openlunk-logo.jpeg" alt="" className="h-full w-full scale-[1.6] object-cover" /></span>
          OpenLunk
        </div>
        <h1 className="font-headline text-4xl leading-tight">Work speaks.<br />Opportunity listens.</h1>
        <p className="mt-5 max-w-sm leading-7 text-white/85">Publish your portfolio, discover teams, and meet face to face in one professional space.</p>
        <div className="mt-12 rounded-md border border-white/30 p-4 text-sm">Portfolio posts · Company updates · OpenLunk Meet</div>
      </section>
      <section className="p-8 md:p-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-light-primary">{mode === 'register' ? 'Join OpenLunk' : 'Welcome back'}</p>
        <h2 className="mt-2 font-headline text-3xl">{mode === 'register' ? 'Create your account' : 'Sign in'}</h2>
        <div className="mt-6 flex gap-2">
          <button type="button" className={mode === 'register' ? 'pill-primary' : 'pill-secondary'} onClick={() => { setMode('register'); setError(''); }}>Sign up</button>
          <button type="button" className={mode === 'login' ? 'pill-primary' : 'pill-secondary'} onClick={() => { setMode('login'); setError(''); }}>Log in</button>
        </div>
        <form className="mt-6 space-y-4" onSubmit={event => void submit(event)}>
          {mode === 'register' && <>
            <fieldset><legend className="label">I am joining as</legend><div className="grid grid-cols-2 gap-2">
              {(['APPLICANT', 'COMPANY'] as const).map(option => <button key={option} type="button" aria-pressed={role === option} className={role === option ? 'pill-primary' : 'pill-secondary'} onClick={() => setRole(option)}>
                <Icon name={option === 'APPLICANT' ? 'person' : 'business'} size={18} />{option === 'APPLICANT' ? 'Applicant' : 'Company'}
              </button>)}
            </div></fieldset>
            <div><label className="label" htmlFor="name">{role === 'COMPANY' ? 'Organization name' : 'Your name'}</label><input id="name" className="field" required minLength={2} value={displayName} onChange={event => setDisplayName(event.target.value)} /></div>
            <div><label className="label" htmlFor="username">Username</label><input id="username" className="field" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_]+" autoComplete="username" value={username} onChange={event => setUsername(event.target.value.toLowerCase())} placeholder="your_username" /><p className="mt-1 text-xs text-light-on-surface-variant">3–24 letters, numbers, or underscores.</p></div>
          </>}
          {mode === 'register' ? <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" required value={email} onChange={event => setEmail(event.target.value)} /></div>
            : <div><label className="label" htmlFor="identifier">Username or email</label><input id="identifier" className="field" required autoComplete="username" value={identifier} onChange={event => setIdentifier(event.target.value)} placeholder="your_username" /></div>}
          <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" className="field" required minLength={mode === 'register' ? 10 : undefined} value={password} onChange={event => setPassword(event.target.value)} /></div>
          {error && <p role="alert" className="text-sm text-light-error">{error}</p>}
          <button disabled={busy} className="pill-primary w-full">{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}</button>
        </form>
        {import.meta.env.DEV && <div className="mt-6 border-t border-light-outline-variant pt-5">
          <p className="mb-3 text-sm font-semibold">Try a demo account</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} className="pill-secondary" onClick={() => void useDemo('APPLICANT')}>Applicant demo</button>
            <button type="button" disabled={busy} className="pill-secondary" onClick={() => void useDemo('COMPANY')}>Company demo</button>
          </div>
        </div>}
      </section>
    </div>
  </main>;
}
