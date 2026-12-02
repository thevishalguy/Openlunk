import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents, Conversation, Message, InterviewSession } from '@openlunk/shared';
import { api, baseUrl, json } from '../api';
import { useAuth } from '../session';
import { Avatar, Icon } from '../ui';
import { calendarLinks } from '../calendar';

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
export function MessagesPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const selected = params.get('conversation');
  const [threads, setThreads] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [interviews, setInterviews] = useState<InterviewSession[]>([]);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [showSchedule, setShowSchedule] = useState(false);
  const [error, setError] = useState('');
  const socket = useMemo<ChatSocket>(() => io(baseUrl, { withCredentials: true, autoConnect: false }), []);
  useEffect(() => { socket.connect(); return () => { socket.disconnect(); }; }, [socket]);
  useEffect(() => { void api<Conversation[]>('/conversations').then(list => { setThreads(list); if (!selected && list[0]) setParams({ conversation: list[0].id }); }).catch(e => setError(String(e))); }, [selected, setParams]);
  useEffect(() => {
    if (!selected) return;
    socket.emit('conversation:join', selected);
    void api<{ messages: Message[]; interviews: InterviewSession[] }>(`/conversations/${selected}/messages`).then(data => {
      setMessages(data.messages); setInterviews(data.interviews);
      setThreads(list => list.map(t => t.id === selected ? { ...t, unreadCount: 0 } : t));
    }).catch(e => setError(String(e)));
    const onMessage = (m: Message) => {
      if (m.conversationId === selected) setMessages(list => list.some(x => x.id === m.id) ? list : [...list, m]);
      setThreads(list => list.map(t => t.id === m.conversationId ? { ...t, lastMessage: m.body, unreadCount: m.conversationId === selected || m.senderId === user?.id ? 0 : t.unreadCount + 1 } : t));
    };
    const onInterview = (i: InterviewSession) => { if (i.conversationId === selected) setInterviews(list => list.some(x => x.id === i.id) ? list : [...list, i]); };
    socket.on('message:new', onMessage); socket.on('interview:created', onInterview);
    return () => { socket.off('message:new', onMessage); socket.off('interview:created', onInterview); };
  }, [selected, socket, user?.id]);
  async function send(e: FormEvent) {
    e.preventDefault(); if (!selected || !text.trim()) return;
    try { const message = await api<Message>(`/conversations/${selected}/messages`, { method: 'POST', body: json({ body: text.trim() }) }); setMessages(list => list.some(x => x.id === message.id) ? list : [...list, message]); setText(''); }
    catch (cause) { setError(String(cause)); }
  }
  async function createInterview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!selected) return;
    const form = new FormData(e.currentTarget); const date = String(form.get('startsAt') || '');
    try { const interview = await api<InterviewSession>(`/conversations/${selected}/interviews`, { method: 'POST', body: json({ title: form.get('title'), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, ...(date ? { startsAt: new Date(date).toISOString() } : {}) }) }); setInterviews(list => [...list, interview]); setShowSchedule(false); }
    catch (cause) { setError(String(cause)); }
  }
  const active = threads.find(t => t.id === selected);
  return <main className="mx-auto max-w-[1128px] px-4 py-6 sm:px-6"><div className="grid min-h-[min(760px,calc(100vh-120px))] overflow-hidden rounded-md border border-light-outline-variant bg-white shadow-card md:grid-cols-12">
    <aside className="border-b border-light-outline-variant bg-white md:col-span-4 md:border-b-0 md:border-r">
      <div className="border-b border-light-outline-variant px-5 py-5"><div className="flex items-center justify-between gap-3"><h1 className="font-headline text-xl font-semibold">Messages</h1>{user?.role === 'COMPANY' && <Link to="/messages/new" className="text-sm font-semibold text-[#b85334] hover:underline">New message</Link>}</div>
        <label className="mt-4 block text-xs font-semibold text-light-on-surface-variant" htmlFor="conversation-search">Search your conversations</label>
        <div className="relative mt-1.5"><Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant" /><input id="conversation-search" className="field !bg-white !pl-10" type="search" placeholder="Name or message" value={search} onChange={e => setSearch(e.target.value)} /></div>
      </div>
      <div aria-label="Conversations" className="max-h-80 overflow-y-auto md:max-h-[650px]">
        {threads.filter(t => `${t.otherName} ${t.lastMessage || ''}`.toLowerCase().includes(search.toLowerCase())).map(t => <button key={t.id} aria-current={selected === t.id ? 'true' : undefined} className={`flex w-full items-center gap-3 border-b border-light-outline-variant px-5 py-4 text-left transition-colors hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 ${selected === t.id ? 'border-l-[3px] border-l-[#b85334] bg-[#b85334]/[0.07]' : 'border-l-[3px] border-l-transparent'}`} onClick={() => setParams({ conversation: t.id })}><Avatar name={t.otherName} url={t.otherAvatarUrl} className="h-10 w-10 text-xs" /><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{t.otherName}</strong><span className="mt-0.5 block truncate text-xs leading-5 text-light-on-surface-variant">{t.lastMessage || 'Start a conversation'}</span></span>{t.unreadCount > 0 && <span className="rounded-full bg-[#b85334] px-2 py-0.5 text-xs text-white">{t.unreadCount}</span>}</button>)}
        {!threads.length ? <p className="p-5 text-sm text-light-on-surface-variant">Conversations will appear here after you message someone.</p> : !threads.some(t => `${t.otherName} ${t.lastMessage || ''}`.toLowerCase().includes(search.toLowerCase())) && <p className="p-5 text-sm text-light-on-surface-variant">No conversations match your search.</p>}
      </div>
    </aside><section className="flex min-w-0 flex-col md:col-span-8"><header className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant px-5 py-4"><div className="flex items-center gap-3">{active && <Avatar name={active.otherName} url={active.otherAvatarUrl} className="h-9 w-9 text-xs" />}<div><h2 className="font-headline text-lg font-semibold">{active?.otherName || 'Select a conversation'}</h2>{active && <p className="text-xs text-light-on-surface-variant">Direct message</p>}</div></div>{selected && user?.role === 'COMPANY' && <button className="pill-secondary" onClick={() => setShowSchedule(value => !value)}><Icon name="videocam" size={18} />Interview</button>}</header>
      {error && <p role="alert" className="p-3 text-sm text-light-error">{error}</p>}
      {showSchedule && <form className="flex flex-wrap gap-2 border-b border-light-outline-variant bg-light-surface-container-low p-4" onSubmit={e => void createInterview(e)}><input className="field flex-1" name="title" required placeholder="Interview title" /><input className="field flex-1" name="startsAt" type="datetime-local" aria-label="Schedule date and time; leave blank to start now" /><button className="pill-primary">Create room</button></form>}
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#fdf8f5] px-4 py-6 sm:px-6">
        {selected && !messages.length && <p className="mx-auto max-w-xs py-16 text-center text-sm text-light-on-surface-variant">Start the conversation with a message.</p>}
        {messages.map((m, index) => {
          const own = m.senderId === user?.id;
          const interview = interviews.find(i => i.id === m.interviewId);
          const links = interview ? calendarLinks(interview) : null;
          const day = new Date(m.createdAt).toDateString();
          const previousDay = index ? new Date(messages[index - 1].createdAt).toDateString() : '';
          return <Fragment key={m.id}>
            {day !== previousDay && <div className="flex items-center gap-3 py-3" role="separator" aria-label={new Date(m.createdAt).toLocaleDateString(undefined, { dateStyle: 'full' })}><span className="h-px flex-1 bg-light-outline-variant" /><span className="text-[11px] font-semibold text-light-on-surface-variant">{new Date(m.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span><span className="h-px flex-1 bg-light-outline-variant" /></div>}
            <div className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
              <div className={`w-fit max-w-[82%] rounded-2xl border px-4 py-2.5 shadow-sm sm:max-w-[70%] ${own ? 'rounded-br-sm border-[#b85334]/20 bg-[#b85334] text-white' : 'rounded-bl-sm border-light-outline-variant bg-white text-light-on-surface'}`}>
                <p className="break-words whitespace-pre-wrap text-sm leading-6">{m.body}</p>
                {interview && <div className="mt-3 border-t border-current/20 pt-3"><p className="text-xs">{interview.startsAt ? new Date(interview.startsAt).toLocaleString(undefined, { timeZoneName: 'short' }) : 'Ready now'}</p><Link className={`mt-2 inline-block text-xs font-semibold underline ${own ? 'text-white' : 'text-[#b85334]'}`} to={interview.roomPath}>Enter interview room</Link>{links && <div className="mt-2 flex flex-wrap gap-3 text-xs"><a href={links.google} target="_blank" rel="noreferrer" className="underline">Google Calendar</a><a href={links.outlook} target="_blank" rel="noreferrer" className="underline">Outlook</a></div>}</div>}
                {m.fileUrl && <a href={m.fileUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block text-xs underline">Open shared file ↗</a>}
                <time dateTime={m.createdAt} className={`mt-1 block text-right text-[11px] ${own ? 'text-white/75' : 'text-light-on-surface-variant'}`}>{new Date(m.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>
              </div>
            </div>
          </Fragment>;
        })}
      </div>
      {selected && <form className="flex items-end gap-2 border-t border-light-outline-variant bg-white px-4 py-3 sm:px-5" onSubmit={e => void send(e)}><label className="sr-only" htmlFor="chat-message">Write a message</label><input id="chat-message" className="field min-h-11 !bg-white focus-visible:ring-[#b85334]/20" value={text} onChange={e => setText(e.target.value)} placeholder="Write a message…" /><button disabled={!text.trim()} className="pill-primary min-h-11 shrink-0 !bg-[#b85334] px-5 hover:!bg-light-primary">Send</button></form>}
    </section></div></main>;
}
