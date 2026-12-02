import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Comment, Conversation, Post } from '@openlunk/shared';
import { api, json } from '../api';
import { useAuth } from '../session';
import { Avatar, Icon, PageTitle } from '../ui';

export function FeedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'APPLICANT' | 'COMPANY'>(user?.role === 'COMPANY' ? 'APPLICANT' : 'COMPANY');
  const [posts, setPosts] = useState<Post[]>([]);
  const [query, setQuery] = useState('');
  const [skill, setSkill] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true); setFeedError('');
    void api<Post[]>(`/posts?authorRole=${tab}&q=${encodeURIComponent(query)}&skill=${encodeURIComponent(skill)}`)
      .then(result => { if (active) setPosts(result); })
      .catch(cause => { if (active) { setPosts([]); setFeedError(String(cause)); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tab, query, skill]);

  async function engage(id: string, kind: 'LIKE' | 'BOOKMARK') {
    try {
      const result = await api<{ active: boolean }>(`/posts/${id}/engagement`, { method: 'POST', body: json({ kind }) });
      setPosts(current => current.map(post => {
        if (post.id !== id) return post;
        return kind === 'LIKE'
          ? { ...post, liked: result.active, likeCount: post.likeCount + (result.active ? 1 : -1) }
          : { ...post, bookmarked: result.active };
      }));
    } catch (cause) { setNotice(String(cause)); }
  }

  async function contact(authorId: string) {
    try {
      const conversation = await api<Conversation>('/conversations', { method: 'POST', body: json({ otherUserId: authorId }) });
      navigate(`/messages?conversation=${conversation.id}`);
    } catch (cause) { setNotice(String(cause)); }
  }

  async function apply(id: string) {
    try {
      await api(`/posts/${id}/apply`, { method: 'POST', body: json({ note: '' }) });
      await api(`/posts/${id}/click`, { method: 'POST' });
      setNotice('Application submitted.');
    } catch (cause) { setNotice(String(cause)); }
  }

  const applicant = user?.role === 'APPLICANT';
  const hasFilters = Boolean(query.trim() || skill.trim());
  const resetFilters = () => { setQuery(''); setSkill(''); };
  return <main className="mx-auto max-w-[1128px] px-4 py-6 sm:px-6">
    <PageTitle eyebrow="Discover" title={tab === 'APPLICANT' ? 'Talent portfolio feed' : 'Company feed'} action={
      <Link to="/posts/new" className="pill-primary no-underline"><Icon name="add" size={18} />{applicant ? 'Publish portfolio post' : 'Create company post'}</Link>
    } />
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
      <aside className="card p-5 lg:col-span-3">
        {user && <div className="mb-5 flex items-center gap-3 border-b border-light-outline-variant pb-4">
          <Avatar name={user.displayName} url={user.avatarUrl} />
          <div><p className="text-sm font-semibold">{user.displayName}</p><p className="text-xs text-light-on-surface-variant">{applicant ? 'Applicant' : 'Organization'}</p></div>
        </div>}
        <h2 className="font-headline text-lg font-semibold">Find posts</h2>
        <p className="mt-1 text-xs leading-5 text-light-on-surface-variant">Search this feed by topic or narrow it to a skill.</p>
        <div className="mt-4 space-y-4">
          <div><label className="label" htmlFor="feed-search">Keywords</label><input id="feed-search" className="field" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Title or topic" /></div>
          <div><label className="label" htmlFor="feed-skill">Skill or role</label><input id="feed-skill" className="field" value={skill} onChange={event => setSkill(event.target.value)} placeholder="e.g. TypeScript" /></div>
          {hasFilters && <button className="text-sm font-semibold text-[#b85334] hover:underline" onClick={resetFilters}>Clear filters</button>}
        </div>
      </aside>
      <section className="space-y-4 lg:col-span-6" aria-label={tab === 'APPLICANT' ? 'Talent feed' : 'Company feed'}>
        <div className="card flex gap-1 p-1.5" role="group" aria-label="Feed type">
          <button aria-pressed={tab === 'APPLICANT'} className={`feed-tab flex-1 ${tab === 'APPLICANT' ? 'feed-tab-active' : ''}`} onClick={() => setTab('APPLICANT')}>Talent feed</button>
          <button aria-pressed={tab === 'COMPANY'} className={`feed-tab flex-1 ${tab === 'COMPANY' ? 'feed-tab-active' : ''}`} onClick={() => setTab('COMPANY')}>Company feed</button>
        </div>
        {user && <Link to="/posts/new" className="card flex items-center gap-3 p-4 no-underline transition-colors hover:bg-light-surface-container-low">
          <Avatar name={user.displayName} url={user.avatarUrl} className="h-10 w-10 text-sm" />
          <span className="flex-1 text-sm text-light-on-surface-variant">{applicant ? 'Share a project or a work update…' : 'Share an opening or a company update…'}</span>
          <Icon name="edit_square" size={20} className="text-[#b85334]" />
        </Link>}
        {notice && <p role="status" className="text-sm text-light-primary">{notice}</p>}
        {loading ? <div className="card p-8 text-sm text-light-on-surface-variant" role="status">Loading posts…</div>
          : feedError ? <div className="card p-8" role="alert"><h2 className="font-headline text-xl">Posts could not load</h2><p className="mt-2 text-sm text-light-on-surface-variant">{feedError}</p></div>
          : posts.length ? posts.map(post => <PostCard key={post.id} post={post} onEngage={engage} onContact={contact} onApply={apply} />)
          : <div className="card px-6 py-10 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-[#b85334]"><Icon name="dynamic_feed" size={26} /></span><h2 className="mt-4 font-headline text-xl">{hasFilters ? 'No posts match these filters' : tab === 'COMPANY' ? 'Company stories are on their way' : 'Talent stories are on their way'}</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-light-on-surface-variant">{hasFilters ? 'Try a broader topic or remove the filters to see the full feed.' : tab === 'COMPANY' ? 'Company updates and open roles will appear here as organizations publish.' : 'Applicant projects and work updates will appear here as people publish.'}</p>{hasFilters && <button className="pill-primary mt-5" onClick={resetFilters}>Show all posts</button>}</div>}
      </section>
      <aside className="space-y-4 lg:col-span-3">
        <div className="card p-5">
          <h2 className="font-headline text-lg font-semibold">Your next connection</h2>
          <p className="mt-2 text-sm leading-6 text-light-on-surface-variant">A good conversation can start with one thoughtful question.</p>
          <Link to="/messages" className="mt-4 inline-block text-sm font-semibold text-light-primary">Open messages →</Link>
        </div>
        <div className="card p-5" aria-labelledby="notices-title">
          <div className="flex items-center gap-2"><Icon name="notifications" size={18} className="text-light-primary" /><h2 id="notices-title" className="text-sm font-semibold">Notices</h2></div>
          <ul className="mt-4 space-y-3 text-sm text-light-on-surface-variant">
            <li className="border-b border-light-outline-variant pb-3">{applicant ? 'Add a picture and a short work update to make your profile easier to recognize.' : 'Share a team update to show applicants what your organization is working on.'}</li>
            <li className="border-b border-light-outline-variant pb-3">Interview invitations appear in your messages.</li>
            <li>Meet rooms are private to invited participants.</li>
          </ul>
        </div>
      </aside>
    </div>
  </main>;
}

function PostCard({ post, onEngage, onContact, onApply }: {
  post: Post;
  onEngage: (id: string, kind: 'LIKE' | 'BOOKMARK') => Promise<void>;
  onContact: (id: string) => Promise<void>;
  onApply: (id: string) => Promise<void>;
}) {
  const { user } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  useEffect(() => { if (user && user.id !== post.authorId) void api(`/posts/${post.id}/view`, { method: 'POST' }).catch(() => {}); }, [post.id, post.authorId, user]);

  async function toggleComments() {
    if (!showComments) setComments(await api<Comment[]>(`/posts/${post.id}/comments`));
    setShowComments(value => !value);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim()) return;
    const comment = await api<Comment>(`/posts/${post.id}/comments`, { method: 'POST', body: json({ body }) });
    setComments(current => [...current, comment]); setBody('');
  }

  const firstMedia = post.media[0];
  return <article className="card overflow-hidden">
    <header className="flex items-start gap-3 px-5 pb-3 pt-5">
      <Avatar name={post.authorName} url={post.authorAvatarUrl} />
      <div className="min-w-0 flex-1"><Link className="font-semibold no-underline hover:text-light-primary" to={`/profiles/${post.authorId}`}>{post.authorName}</Link>
        <p className="text-xs text-light-on-surface-variant">{post.authorRole === 'COMPANY' ? 'Organization' : 'Applicant'} · {new Date(post.createdAt).toLocaleDateString()}</p>
      </div>
      <span className="rounded-full bg-light-surface-container-low px-3 py-1 text-xs font-semibold text-[#b85334]">{post.formatLabel || post.kind.replace('_', ' ')}</span>
    </header>
    <div className="px-5 pb-4">
      <h2 className="font-headline text-[22px] font-semibold leading-7">{post.title}</h2>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{post.body}</p>
      {post.codeSnippet && <pre className="mt-3 overflow-x-auto rounded bg-light-surface-container-low p-3 font-mono text-xs">{post.codeSnippet}</pre>}
      {post.kind === 'JOB' ? <div className="mt-4 rounded border border-light-outline-variant bg-light-surface-container-low/50 p-3" aria-label="Role details">
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-light-on-surface-variant">
          {(post.location || post.remote) && <span className="inline-flex items-center gap-1"><Icon name="location_on" size={16} />{post.location || 'Location flexible'}{post.remote && ' · Remote'}</span>}
          {post.compensationMin != null && <span className="inline-flex items-center gap-1 font-semibold text-light-primary"><Icon name="payments" size={16} />{post.currency || 'USD'} {post.compensationMin.toLocaleString()}{post.compensationMax ? `–${post.compensationMax.toLocaleString()}` : '+'}</span>}
        </div>
        {post.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{post.tags.map(tag => <span key={tag} className="rounded-full border border-light-outline-variant bg-white px-2.5 py-1 text-xs">{tag}</span>)}</div>}
      </div> : post.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{post.tags.map(tag => <span key={tag} className="rounded-full bg-light-secondary-container px-2.5 py-1 text-xs">{tag}</span>)}</div>}
      {post.projectUrl && <a href={post.projectUrl} target="_blank" rel="noopener noreferrer" onClick={() => { void api(`/posts/${post.id}/click`, { method: 'POST' }).catch(() => {}); }} className="mt-3 block text-sm text-light-tertiary">View link ↗</a>}
    </div>
    {firstMedia && <div className="border-y border-light-outline-variant bg-light-surface-container-low">
      {firstMedia.kind === 'IMAGE' ? <img src={firstMedia.url} alt={firstMedia.name} className="max-h-80 w-full object-cover" />
        : <a className="block p-5 text-sm text-light-primary" href={firstMedia.url} target="_blank" rel="noopener noreferrer">Open {firstMedia.name} ↗</a>}
    </div>}
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-1">
      <button aria-label={post.liked ? 'Unlike post' : 'Like post'} aria-pressed={post.liked} className={`pill-secondary !border-0 !px-3 ${post.liked ? '!text-red-600' : ''}`} onClick={() => void onEngage(post.id, 'LIKE')}>
        <Icon name="favorite" filled={post.liked} size={18} className={post.liked ? 'text-red-600' : ''} />{post.likeCount}
      </button>
      <button className="pill-secondary !border-0 !px-3" onClick={() => void toggleComments()}><Icon name="chat_bubble_outline" size={18} />{post.commentCount}</button>
      <button aria-label={post.bookmarked ? 'Remove bookmark' : 'Bookmark post'} aria-pressed={post.bookmarked} className="pill-secondary !border-0 !px-3" onClick={() => void onEngage(post.id, 'BOOKMARK')}><Icon name={post.bookmarked ? 'bookmark' : 'bookmark_border'} size={18} /></button>
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {post.authorId !== user?.id && post.authorRole !== user?.role && <button className="pill-secondary" onClick={() => void onContact(post.authorId)}><Icon name="mail" size={18} />Message</button>}
        {user?.role === 'APPLICANT' && post.kind === 'JOB' && !post.closed && <button className="pill-primary" onClick={() => void onApply(post.id)}>Apply</button>}
      </div>
    </footer>
    {showComments && <div className="border-t border-light-outline-variant bg-light-surface-container-low p-4">
      <div className="space-y-2">{comments.map(comment => <p className="rounded bg-white p-2 text-sm" key={comment.id}><strong>{comment.authorName}</strong> {comment.body}</p>)}</div>
      <form className="mt-3 flex gap-2" onSubmit={event => void submit(event)}><input className="field" aria-label="Write a comment" value={body} onChange={event => setBody(event.target.value)} placeholder="Write a comment" /><button className="pill-primary">Post</button></form>
    </div>}
  </article>;
}
