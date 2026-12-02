import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Conversation, InterviewSession, UserSearchResult } from '@openlunk/shared';
import { api, json } from '../api';
import { UsernamePicker } from '../UsernamePicker';
import { Avatar, Icon } from '../ui';

export function ScheduleInterviewPage() {
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState<UserSearchResult | null>(null);
  const [title, setTitle] = useState('Portfolio walkthrough');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [timeZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const start = date && time ? new Date(`${date}T${time}`) : null;
  const validStart = start && Number.isFinite(start.getTime()) && start.getTime() > Date.now() ? start : null;
  const ready = Boolean(candidate && title.trim() && validStart);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!candidate) { setError('Choose a candidate from the search results.'); return; }
    if (!title.trim()) { setError('Enter an interview title.'); return; }
    if (!date || !time || !validStart) { setError('Choose a valid future date and time.'); return; }
    setBusy(true); setError('');
    try {
      const conversation = await api<Conversation>('/conversations', { method: 'POST', body: json({ otherUserId: candidate.id }) });
      await api<InterviewSession>(`/conversations/${conversation.id}/interviews`, {
        method: 'POST',
        body: json({ title: title.trim(), startsAt: validStart.toISOString(), timeZone }),
      });
      navigate(`/messages?conversation=${conversation.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not schedule interview');
    } finally { setBusy(false); }
  }

  return <main className="mx-auto max-w-[1020px] px-4 py-8 sm:px-6 sm:py-10">
    <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs text-light-on-surface-variant">
      <Link to="/workspace" className="hover:text-light-primary">Workspace</Link><span aria-hidden="true">/</span>
      <span>Interviews</span><span aria-hidden="true">/</span><span aria-current="page" className="font-semibold text-light-primary">New</span>
    </nav>
    <div className="mb-7">
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-light-primary">Company workspace</p>
      <h1 className="font-headline text-3xl font-semibold leading-tight sm:text-4xl">Schedule an online interview</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-light-on-surface-variant">Choose a candidate and a time. You can review the details before sending the invitation.</p>
    </div>
    <form noValidate onSubmit={event => void submit(event)} className="schedule-card overflow-hidden rounded-md border border-light-outline-variant bg-white">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_290px]">
        <div className="space-y-7 p-5 sm:p-8">
          <section aria-labelledby="candidate-heading">
            <div className="mb-3 flex items-center gap-2"><span className="schedule-step">1</span><h2 id="candidate-heading" className="font-headline text-lg font-semibold">Candidate</h2></div>
            <label className="label" htmlFor="applicant-username-search">Select candidate <span aria-hidden="true" className="text-light-primary">*</span><span className="sr-only">required</span></label>
            {!candidate ? <UsernamePicker role="APPLICANT" candidates placeholder="Search by name, email, username, or applied role" onSelect={person => { setCandidate(person); setError(''); }} /> :
              <div className="flex items-center gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
                <Avatar name={candidate.displayName} url={candidate.avatarUrl} className="h-10 w-10" />
                <div className="min-w-0 flex-1"><strong className="block truncate text-sm">{candidate.displayName}</strong><span className="block text-xs text-light-on-surface-variant">@{candidate.username}{candidate.appliedRoles?.length ? ` · ${candidate.appliedRoles.join(', ')}` : ''}</span></div>
                <button type="button" className="text-sm font-semibold text-light-primary hover:underline" onClick={() => setCandidate(null)}>Change</button>
              </div>}
            <p className="mt-2 text-xs text-light-on-surface-variant">Select a person from the results to attach the invitation to their account.</p>
          </section>
          <section aria-labelledby="details-heading">
            <div className="mb-3 flex items-center gap-2"><span className="schedule-step">2</span><h2 id="details-heading" className="font-headline text-lg font-semibold">Interview details</h2></div>
            <div><label className="label" htmlFor="interview-title">Interview title <span aria-hidden="true" className="text-light-primary">*</span><span className="sr-only">required</span></label><input id="interview-title" className="field" maxLength={150} value={title} onChange={event => setTitle(event.target.value)} aria-required="true" placeholder="e.g. Portfolio walkthrough" /></div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="interview-date">Date <span aria-hidden="true" className="text-light-primary">*</span><span className="sr-only">required</span></label><input id="interview-date" type="date" className="field" value={date} min={new Date().toLocaleDateString('en-CA')} onChange={event => setDate(event.target.value)} aria-required="true" /><p className="mt-1 text-xs text-light-on-surface-variant">Choose a calendar date</p></div>
              <div><label className="label" htmlFor="interview-time">Time <span aria-hidden="true" className="text-light-primary">*</span><span className="sr-only">required</span></label><input id="interview-time" type="time" className="field" value={time} onChange={event => setTime(event.target.value)} aria-required="true" /><p className="mt-1 text-xs text-light-on-surface-variant">Your local time, shown in 24-hour format</p></div>
            </div>
            <div className="mt-4 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
              <div className="flex items-center gap-2"><Icon name="schedule" size={18} className="text-light-primary" /><span className="text-sm font-semibold">Your time zone</span><span className="ml-auto rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-light-on-surface-variant">Auto-detected</span></div>
              <p className="mt-1 pl-6 text-sm">{timeZone}</p>
            </div>
            <p className="mt-3 text-xs leading-5 text-light-on-surface-variant">The candidate will see the interview time in their own local zone. Calendar links appear after scheduling.</p>
          </section>
        </div>
        <aside aria-label="Interview summary" className="border-t border-light-outline-variant bg-light-surface-container-low/60 p-5 sm:p-7 lg:border-l lg:border-t-0">
          <div className="flex items-center gap-2 text-light-primary"><Icon name="event_available" size={20} /><h2 className="font-headline text-lg font-semibold">Review invitation</h2></div>
          {ready ? <dl className="mt-5 space-y-4 text-sm">
            <div><dt className="text-xs text-light-on-surface-variant">Candidate</dt><dd className="mt-1 font-semibold">{candidate?.displayName}</dd></div>
            <div><dt className="text-xs text-light-on-surface-variant">Interview</dt><dd className="mt-1 font-semibold">{title.trim()}</dd></div>
            <div><dt className="text-xs text-light-on-surface-variant">Your local time</dt><dd className="mt-1 font-semibold">{validStart?.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
            {candidate?.timeZone && validStart && <div><dt className="text-xs text-light-on-surface-variant">Candidate time ({candidate.timeZone})</dt><dd className="mt-1 font-semibold">{validStart.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: candidate.timeZone })}</dd></div>}
          </dl> : <p className="mt-5 text-sm leading-6 text-light-on-surface-variant">Select a candidate and add the interview details to preview the invitation here.</p>}
          <div className="mt-6 border-t border-light-outline-variant pt-4 text-xs leading-5 text-light-on-surface-variant"><Icon name="calendar_month" size={16} className="mr-1 align-middle text-light-primary" />Google Calendar and Outlook links will be available in the conversation after scheduling.</div>
        </aside>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant bg-white px-5 py-4 sm:px-8">
        <Link to="/workspace" className="text-sm font-semibold text-light-on-surface-variant hover:text-light-primary">Back to workspace</Link>
        <div className="flex flex-col items-end gap-2">{error && <p role="alert" className="max-w-sm text-right text-sm text-light-error">{error}</p>}<button disabled={busy} className="pill-primary px-6 py-3"><Icon name="event" size={18} />{busy ? 'Scheduling…' : 'Schedule interview'}</button></div>
      </div>
    </form>
  </main>;
}
