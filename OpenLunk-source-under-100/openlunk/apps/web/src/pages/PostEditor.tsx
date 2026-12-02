import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Post, PostKind, PostMedia } from '@openlunk/shared';
import { api, json } from '../api';
import { useAuth } from '../session';
import { Icon } from '../ui';

type UploadedMedia = Pick<PostMedia, 'kind' | 'url' | 'name'>;

export function PostEditor() {
  const { id } = useParams();
  const [query] = useSearchParams();
  const useExample = query.get('example') === '1';
  const { user } = useAuth();
  const navigate = useNavigate();
  const company = user?.role === 'COMPANY';
  const [formatLabel, setFormatLabel] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [tags, setTags] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [location, setLocation] = useState('');
  const [remote, setRemote] = useState(false);
  const [compensationMin, setCompensationMin] = useState('');
  const [compensationMax, setCompensationMax] = useState('');
  const [media, setMedia] = useState<UploadedMedia[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      if (useExample) {
        setFormatLabel(company ? 'Team update' : 'Work update');
        setTitle(company ? 'What our team built this week' : 'A small change that improved my project');
        setBody(company
          ? 'This week our team shipped a clearer workflow. We started with feedback from users, tested two approaches, and chose the one that made the next step easier to understand. Here is what we learned.'
          : 'I recently worked on a project that needed a simpler onboarding flow. I tested the first version with users, noticed where they paused, and changed the wording and layout. Here is what I learned and what I would improve next.');
        setTags(company ? 'Team, Product' : 'Project, UX');
      }
      return;
    }
    void api<Post>(`/posts/${id}`).then(post => {
      if (post.authorId !== user?.id) throw Error('This post belongs to another user');
      setFormatLabel(post.formatLabel || post.kind.replace('_', ' '));
      setTitle(post.title); setBody(post.body); setCodeSnippet(post.codeSnippet || '');
      setTags(post.tags.join(', ')); setProjectUrl(post.projectUrl || '');
      setLocation(post.location || ''); setRemote(post.remote);
      setCompensationMin(String(post.compensationMin ?? ''));
      setCompensationMax(String(post.compensationMax ?? ''));
      setMedia(post.media);
    }).catch(cause => setError(String(cause)));
  }, [id, user?.id, company, useExample]);

  async function upload(file: File) {
    const form = new FormData(); form.append('file', file);
    const uploaded = await api<UploadedMedia>('/uploads', { method: 'POST', body: form });
    setMedia(current => [...current, uploaded]);
  }

  function internalKind(): PostKind {
    if (!company) return 'PORTFOLIO';
    return /job|role|hiring|opening|position/i.test(formatLabel) || Boolean(compensationMin) ? 'JOB' : 'UPDATE';
  }

  async function save(published: boolean) {
    if (!title.trim() || !body.trim() || !formatLabel.trim()) {
      setError('Add a post type, headline, and description first.'); return;
    }
    setBusy(true); setError('');
    try {
      await api(`/posts${id ? `/${id}` : ''}`, {
        method: id ? 'PUT' : 'POST',
        body: json({
          kind: internalKind(), formatLabel: formatLabel.trim(), title, body,
          codeSnippet: codeSnippet || null,
          tags: tags.split(',').map(tag => tag.trim()).filter(Boolean),
          projectUrl: projectUrl || null, location: location || null, remote,
          compensationMin: compensationMin ? Number(compensationMin) : null,
          compensationMax: compensationMax ? Number(compensationMax) : null,
          currency: compensationMin ? 'USD' : null,
          published, media,
        }),
      });
      navigate(published ? `/profiles/${user?.id}` : '/workspace');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save post'); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!id || !window.confirm('Delete this post?')) return;
    try { await api(`/posts/${id}`, { method: 'DELETE' }); navigate('/workspace'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not delete post'); }
  }

  function publish(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void save(true); }

  return <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
    <div className="mb-6 flex items-center justify-between gap-3">
      <Link to="/workspace" className="flex items-center gap-1 text-sm no-underline"><Icon name="arrow_back" size={18} />Back to Workspace</Link>
      <h1 className="font-headline text-xl">{id ? 'Edit post' : company ? 'New Company Post' : 'New Portfolio Post'}</h1>
    </div>
    <form className="card space-y-6 p-6" onSubmit={publish}>
      <div><label className="label" htmlFor="format">What kind of post is this?</label>
        <input id="format" className="field" value={formatLabel} onChange={event => setFormatLabel(event.target.value)} maxLength={60} required placeholder={company ? 'e.g. Hiring update, team story, product news' : 'e.g. Case study, work update, project note'} />
        <p className="mt-1 text-xs text-light-on-surface-variant">Write your own label. This appears above the post.</p>
      </div>
      <div><label className="label" htmlFor="title">{company ? 'Post headline' : 'Project headline'}</label>
        <input id="title" className="field font-headline text-xl" value={title} onChange={event => setTitle(event.target.value)} minLength={3} maxLength={180} required placeholder={company ? 'What is your team sharing?' : 'What did you build or learn?'} />
      </div>
      <div><label className="label" htmlFor="body">Description</label>
        <textarea id="body" className="field min-h-36" value={body} onChange={event => setBody(event.target.value)} maxLength={10000} required placeholder="Share the work, result, or story behind this post…" />
      </div>
      {!company && <div><label className="label" htmlFor="code">Code snippet (optional)</label><textarea id="code" className="field min-h-28 font-mono text-sm" value={codeSnippet} onChange={event => setCodeSnippet(event.target.value)} placeholder="Paste a small code example…" /></div>}
      <div><span className="label">Showcase media or document</span>
        <label htmlFor="media" className="flex cursor-pointer flex-col items-center rounded-md border-2 border-dashed border-light-outline-variant bg-light-surface-container-low p-6 text-center">
          <span className="mb-2 rounded-full bg-light-primary-container p-3"><Icon name="cloud_upload" /></span>
          <strong>Choose screenshots, video, or PDF</strong>
          <small className="mt-1 text-light-on-surface-variant">PNG, JPG, WebP, MP4, PDF, or text up to 50 MB</small>
        </label>
        <input id="media" className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,video/mp4,application/pdf,text/plain" onChange={event => { const file = event.target.files?.[0]; if (file) void upload(file).catch(cause => setError(String(cause))); }} />
        {media.map((item, index) => <div className="mt-2 flex items-center justify-between text-sm" key={`${item.url}-${index}`}>{item.name}<button type="button" onClick={() => setMedia(current => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button></div>)}
      </div>
      <div><label className="label" htmlFor="tags">{company ? 'Role or topic tags' : 'Tagged skills'}</label><input id="tags" className="field" value={tags} onChange={event => setTags(event.target.value)} placeholder="TypeScript, Design Systems, React" /><p className="mt-1 text-xs text-light-on-surface-variant">Separate tags with commas.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="link">{company ? 'Application or role link' : 'Project link'}</label><input id="link" className="field" type="url" value={projectUrl} onChange={event => setProjectUrl(event.target.value)} placeholder="https://" /></div>
        <div><label className="label" htmlFor="location">Location</label><input id="location" className="field" value={location} onChange={event => setLocation(event.target.value)} placeholder="New York, NY" /></div>
      </div>
      {company && <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={remote} onChange={event => setRemote(event.target.checked)} />Remote</label>
        <div><label className="label" htmlFor="min">Salary from (USD)</label><input id="min" type="number" min="0" className="field" value={compensationMin} onChange={event => setCompensationMin(event.target.value)} /></div>
        <div><label className="label" htmlFor="max">Salary to (USD)</label><input id="max" type="number" min="0" className="field" value={compensationMax} onChange={event => setCompensationMax(event.target.value)} /></div>
      </div>}
      {error && <p role="alert" className="text-sm text-light-error">{error}</p>}
      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-light-outline-variant pt-5">
        {id && <button type="button" className="pill-secondary !text-light-error" onClick={() => void remove()}>Delete post</button>}
        <button type="button" disabled={busy} className="pill-secondary" onClick={() => void save(false)}>Save draft</button>
        <button disabled={busy} className="pill-primary">{busy ? 'Saving…' : 'Publish post'}</button>
      </footer>
    </form>
  </main>;
}
