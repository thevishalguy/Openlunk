import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Application, ApplicationStatus, Conversation, InterviewSession, Post } from '@openlunk/shared';
import { api, json } from '../api';
import { useAuth } from '../session';
import { Avatar, Icon } from '../ui';
import { calendarLinks } from '../calendar';

type Filter = 'All' | 'Jobs' | 'Updates';
const stages: ApplicationStatus[] = ['APPLIED', 'SHORTLISTED', 'INTERVIEWING', 'OFFER'];
export function WorkspacePage() {
  const { user } = useAuth();
  const applicant = user?.role === 'APPLICANT';
  const [posts, setPosts] = useState<Post[]>([]);
  const [threads, setThreads] = useState<Conversation[]>([]);
  const [interviews, setInterviews] = useState<InterviewSession[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [filter, setFilter] = useState<Filter>('All');
  const [menu, setMenu] = useState<string | null>(null);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    void api<Post[]>('/posts/mine').then(setPosts).catch(e => setError(String(e)));
    void api<Conversation[]>('/conversations').then(setThreads).catch(e => setError(String(e)));
    void api<InterviewSession[]>('/interviews').then(setInterviews).catch(e => setError(String(e)));
    if (!applicant) void api<Application[]>('/applications').then(setApplications).catch(e => setError(String(e)));
  }, [applicant]);
  async function changePost(id: string, action: 'draft' | 'publish' | 'archive' | 'restore' | 'close' | 'reopen') {
    try { const updated = await api<Post>(`/posts/${id}/state`, { method: 'PATCH', body: json({ action }) }); setPosts(list => list.map(p => p.id === id ? updated : p)); setMenu(null); }
    catch (cause) { setError(String(cause)); }
  }
  async function changeStage(id: string, status: ApplicationStatus) {
    try { const updated = await api<Application>(`/applications/${id}`, { method: 'PATCH', body: json({ status }) }); setApplications(list => list.map(a => a.id === id ? updated : a)); }
    catch (cause) { setError(String(cause)); }
  }
  async function saveNote(id: string) {
    if (!note.trim()) return;
    try { const saved = await api<NonNullable<Application['notes']>[number]>(`/applications/${id}/notes`, { method: 'POST', body: json({ body: note.trim() }) }); setApplications(list => list.map(a => a.id === id ? { ...a, notes: [saved, ...(a.notes || [])] } : a)); setNote(''); setNoteFor(null); }
    catch (cause) { setError(String(cause)); }
  }
  const filtered = posts.filter(p => filter === 'All' || (filter === 'Jobs' ? p.kind === 'JOB' : p.kind !== 'JOB'));
  const next = interviews.filter(i => i.status !== 'ENDED').sort((a, b) => new Date(a.startsAt || 0).getTime() - new Date(b.startsAt || 0).getTime()).slice(0, 2);
  const unread = threads.reduce((sum, t) => sum + t.unreadCount, 0);
  return <main className="mx-auto max-w-[1128px] space-y-6 px-4 py-6 sm:px-6">
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-light-primary px-5 py-4 text-white"><div><p className="text-xs font-semibold uppercase tracking-wider text-white/75">{applicant ? 'Applicant workspace' : 'Organization workspace'}</p><h1 className="font-headline text-2xl">Welcome back, {user?.displayName}</h1></div><div className="flex flex-wrap gap-3 text-sm"><span className="rounded bg-white/15 px-3 py-2">{posts.filter(p => p.published && !p.archived && !p.closed).length} active posts</span><span className="rounded bg-white/15 px-3 py-2">{applicant ? threads.length : applications.length} {applicant ? 'conversations' : 'applicants'}</span><span className="rounded bg-white/15 px-3 py-2">{unread} unread</span></div></header>
    {error && <p role="alert" className="text-sm text-light-error">{error}</p>}
    <div className="grid gap-6 lg:grid-cols-12"><section className="space-y-5 lg:col-span-8">
      <div className="card p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-headline text-2xl">{applicant ? 'Published portfolio work' : 'Company posts'}</h2><Link to="/posts/new" className="text-sm font-semibold text-light-primary">Create post →</Link></div>
        {!applicant && <div className="mt-4 flex gap-2" role="group" aria-label="Filter posts">{(['All', 'Jobs', 'Updates'] as const).map(value => <button key={value} className={filter === value ? 'pill-primary' : 'pill-secondary'} onClick={() => setFilter(value)}>{value}</button>)}</div>}
        <div className="mt-4 space-y-3">{filtered.map(p => <div key={p.id} className="rounded border border-light-outline-variant p-4"><div className="flex items-start justify-between gap-3"><div><Link to={`/posts/${p.id}/edit`} className="font-semibold">{p.title}</Link><p className="mt-1 text-xs text-light-on-surface-variant">{p.archived ? 'Archived' : p.closed ? 'Closed' : p.published ? 'Published' : 'Draft'} · {p.kind === 'JOB' ? 'Job' : 'Update'}</p></div><div className="relative"><button aria-label={`Manage ${p.title}`} aria-expanded={menu === p.id} className="pill-secondary !px-2" onClick={() => setMenu(menu === p.id ? null : p.id)}>⋯</button>{menu === p.id && <div className="absolute right-0 z-10 mt-1 min-w-40 rounded border border-light-outline-variant bg-white p-1 shadow-card"><Link to={`/posts/${p.id}/edit`} className="block px-3 py-2 text-sm">Edit</Link>{(p.published ? ['draft'] : ['publish']).map(action => <button key={action} className="block w-full px-3 py-2 text-left text-sm" onClick={() => void changePost(p.id, action as 'draft' | 'publish')}>{action === 'draft' ? 'Save as draft' : 'Publish'}</button>)}<button className="block w-full px-3 py-2 text-left text-sm" onClick={() => void changePost(p.id, p.archived ? 'restore' : 'archive')}>{p.archived ? 'Restore' : 'Archive'}</button>{p.kind === 'JOB' && <button className="block w-full px-3 py-2 text-left text-sm" onClick={() => void changePost(p.id, p.closed ? 'reopen' : 'close')}>{p.closed ? 'Reopen job' : 'Close job'}</button>}</div>}</div></div><div className="mt-3 flex flex-wrap gap-4 text-xs text-light-on-surface-variant"><span>{p.viewCount} views</span><span>{p.clickCount} clicks</span><span>{p.applicationCount} applicants</span></div></div>)}{!filtered.length && <p className="text-sm text-light-on-surface-variant">No posts in this view yet.</p>}</div>
      </div>
      {!applicant && <div className="card p-5"><h2 className="font-headline text-2xl">Candidate pipeline</h2><div className="mt-4 space-y-4">{applications.map(a => <div key={a.id} className="rounded border border-light-outline-variant p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><strong>{a.applicantName}</strong><p className="text-xs text-light-on-surface-variant">@{a.applicantUsername} · {a.postTitle}</p></div><select className="field !w-auto" aria-label={`Stage for ${a.applicantName}`} value={a.status} onChange={e => void changeStage(a.id, e.target.value as ApplicationStatus)}>{stages.map(stage => <option key={stage} value={stage}>{stage[0] + stage.slice(1).toLowerCase()}</option>)}</select></div>{a.note && <p className="mt-2 text-sm">{a.note}</p>}<button className="mt-3 text-xs font-semibold text-light-primary" onClick={() => setNoteFor(noteFor === a.id ? null : a.id)}>Internal notes ({a.notes?.length || 0})</button>{noteFor === a.id && <div className="mt-2 space-y-2">{a.notes?.map(n => <p key={n.id} className="rounded bg-light-surface-container-low p-2 text-sm">{n.body}</p>)}<form className="flex gap-2" onSubmit={e => { e.preventDefault(); void saveNote(a.id); }}><input className="field" value={note} onChange={e => setNote(e.target.value)} placeholder="Add a private note" /><button className="pill-primary">Save</button></form></div>}</div>)}{!applications.length && <p className="text-sm text-light-on-surface-variant">Applications will appear here.</p>}</div></div>}
      <div className="card p-5"><div className="flex justify-between"><h2 className="font-headline text-2xl">Conversations</h2><Link to="/messages" className="text-sm font-semibold text-light-primary">Open →</Link></div><div className="mt-4 space-y-2">{threads.slice(0, 4).map(t => <Link key={t.id} to={`/messages?conversation=${t.id}`} className="flex items-center gap-3 rounded border border-light-outline-variant p-3 no-underline"><Avatar name={t.otherName} url={t.otherAvatarUrl} className="h-9 w-9" /><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{t.otherName}</strong><span className="block truncate text-xs text-light-on-surface-variant">{t.lastMessage || 'Start a conversation'}</span></span>{t.unreadCount > 0 && <span className="rounded-full bg-light-primary px-2 py-0.5 text-xs text-white">{t.unreadCount}</span>}</Link>)}{!threads.length && <p className="text-sm text-light-on-surface-variant">No conversations yet.</p>}</div></div>
    </section><aside className="space-y-5 lg:col-span-4"><div className="card p-5"><h2 className="font-semibold">Next video interview</h2>{next.map(i => { const links = calendarLinks(i); return <div key={i.id} className="mt-4 rounded bg-light-surface-container-low p-4"><strong>{i.title}</strong><p className="mt-1 text-xs">{i.startsAt ? new Date(i.startsAt).toLocaleString(undefined, { timeZoneName: 'short' }) : 'Ready now'}</p>{i.timeZone && <p className="text-xs text-light-on-surface-variant">Scheduled in {i.timeZone}</p>}<Link to={i.roomPath} className="pill-primary mt-3 no-underline"><Icon name="videocam" size={18} />Enter room</Link>{links && <div className="mt-3 flex gap-3 text-xs"><a href={links.google} target="_blank" rel="noreferrer">Google Calendar</a><a href={links.outlook} target="_blank" rel="noreferrer">Outlook</a></div>}</div>; })}{!next.length && <p className="mt-3 text-sm text-light-on-surface-variant">Scheduled interviews appear here.</p>}</div><div className="card p-5"><h2 className="font-semibold">Quick actions</h2><div className="mt-4 flex flex-col gap-2"><Link to="/posts/new" className="pill-primary no-underline"><Icon name="add" size={18} />Create post</Link>{!applicant && <Link to="/company/interviews/new" className="pill-secondary no-underline">Schedule interview</Link>}</div></div></aside></div>
  </main>;
}
