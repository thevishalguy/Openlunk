import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Conversation, Post, Profile, Role, User } from '@openlunk/shared';
import { api, json } from '../api';
import { useAuth } from '../session';
import { Avatar, Icon } from '../ui';

export function ProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [timeZone, setTimeZone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [size, setSize] = useState('');
  const [error, setError] = useState('');

  function loadFields(next: Profile) {
    setProfile(next);
    if (next.role === 'APPLICANT') {
      setBio(next.applicant.bio);
      setSkills(next.applicant.skills.join(', '));
      setResumeUrl(next.applicant.resumeUrl || '');
      setSocialLinks(next.applicant.socialLinks.join(', '));
      setExperienceLevel(next.applicant.experienceLevel || '');
      setTimeZone(next.applicant.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone);
    } else {
      setBio(next.company.overview);
      setWebsite(next.company.website || '');
      setIndustry(next.company.industry);
      setSize(next.company.size);
    }
  }

  useEffect(() => {
    if (!id) return;
    void api<Profile>(`/profiles/${id}`).then(loadFields).catch(cause => setError(String(cause)));
    void api<Post[]>(`/posts?authorId=${encodeURIComponent(id)}`).then(setPosts).catch(cause => setError(String(cause)));
  }, [id]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true); setError('');
    try {
      const payload = profile.role === 'APPLICANT'
        ? { bio, skills: skills.split(',').map(value => value.trim()).filter(Boolean), resumeUrl: resumeUrl || null, socialLinks: socialLinks.split(',').map(value => value.trim()).filter(Boolean), experienceLevel: experienceLevel || null, timeZone: timeZone || null }
        : { overview: bio, industry, size, website: website || null };
      loadFields(await api<Profile>('/profiles/me', { method: 'PATCH', body: json(payload) }));
      setEditing(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save profile'); }
    finally { setSaving(false); }
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Choose an image smaller than 5 MB.'); return; }
    const form = new FormData(); form.append('file', file);
    setSaving(true); setError('');
    try {
      const updated = await api<User>('/profiles/me/avatar', { method: 'POST', body: form });
      setUser(updated);
      setProfile(current => current ? { ...current, user: updated } as Profile : null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not upload picture'); }
    finally { setSaving(false); event.target.value = ''; }
  }

  async function changeRole(nextRole: Role) {
    setSaving(true); setError('');
    try {
      const updated = await api<User>('/profiles/me/role', { method: 'PATCH', body: json({ role: nextRole }) });
      setUser(updated);
      loadFields(await api<Profile>('/profiles/me'));
      setPosts(await api<Post[]>(`/posts?authorId=${updated.id}`));
      setEditing(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not change account type'); }
    finally { setSaving(false); }
  }

  async function message() {
    if (!id) return;
    try {
      const conversation = await api<Conversation>('/conversations', { method: 'POST', body: json({ otherUserId: id }) });
      navigate(`/messages?conversation=${conversation.id}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not start conversation'); }
  }

  if (!profile) return <main className="mx-auto max-w-[1128px] p-6">{error || 'Loading profile…'}</main>;
  const own = id === user?.id;
  const description = profile.role === 'APPLICANT' ? profile.applicant.bio : profile.company.overview;

  return <main className="mx-auto max-w-[1128px] px-4 py-6 sm:px-6">
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="space-y-5 lg:col-span-8">
        <div className="card overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-light-primary to-light-primary-container" />
          <div className="p-6">
            <Avatar name={profile.user.displayName} url={profile.user.avatarUrl} className="-mt-14 h-20 w-20 border-4 border-white text-2xl" />
            <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h1 className="font-headline text-[38px] leading-10">{profile.user.displayName}</h1>
                {profile.user.username && <p className="text-sm text-light-primary">@{profile.user.username}</p>}
                <p className="mt-1 text-sm text-light-on-surface-variant">{profile.role === 'APPLICANT' ? 'Applicant portfolio' : `${profile.company.industry || 'Organization'}${profile.company.verified ? ' · Verified' : ''}`}</p>
              </div>
              {own ? <button className="pill-secondary" onClick={() => setEditing(value => !value)}><Icon name="edit" size={18} />Edit profile</button>
                : user ? <button className="pill-primary" onClick={() => void message()}><Icon name="mail" size={18} />Message</button>
                  : <Link className="pill-primary no-underline" to="/auth">Sign in to message</Link>}
            </div>
            <p className="mt-5 whitespace-pre-wrap text-sm leading-6">{description || (own ? 'Add a description to introduce yourself.' : '')}</p>
            {profile.role === 'APPLICANT' && <>
              <div className="mt-4 flex flex-wrap gap-2">{profile.applicant.skills.map(skill => <span className="rounded-full bg-light-secondary-container px-3 py-1 text-xs" key={skill}>{skill}</span>)}</div>
              <div className="mt-3 space-y-1">
                {profile.applicant.resumeUrl && <a className="block text-sm text-light-tertiary" href={profile.applicant.resumeUrl} target="_blank" rel="noopener noreferrer">Resume ↗</a>}
                {profile.applicant.socialLinks.map(link => <a className="block truncate text-sm text-light-tertiary" href={link} target="_blank" rel="noopener noreferrer" key={link}>{link} ↗</a>)}
              </div>
            </>}
            {profile.role === 'COMPANY' && profile.company.website && <a className="mt-3 block text-sm text-light-tertiary" href={profile.company.website} target="_blank" rel="noopener noreferrer">Website ↗</a>}
          </div>
        </div>

        {editing && <form className="card space-y-4 p-5" onSubmit={event => void save(event)}>
          <h2 className="font-headline text-xl">Edit profile</h2>
          <div>
            <span className="label">Profile picture</span>
            <div className="flex items-center gap-4">
              <Avatar name={profile.user.displayName} url={profile.user.avatarUrl} className="h-16 w-16 text-lg" />
              <label className="pill-secondary cursor-pointer"><Icon name="photo_camera" size={18} />Choose picture
                <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void uploadAvatar(event)} />
              </label>
            </div>
            <p className="mt-2 text-xs text-light-on-surface-variant">JPG, PNG, or WebP up to 5 MB. The picture updates when uploaded.</p>
          </div>
          <div><label className="label" htmlFor="bio">{profile.role === 'APPLICANT' ? 'Bio' : 'Company overview'}</label><textarea id="bio" className="field min-h-28" value={bio} onChange={event => setBio(event.target.value)} /></div>
          {profile.role === 'APPLICANT' ? <div className="space-y-3">
            <div><label className="label" htmlFor="skills">Skills</label><input id="skills" className="field" value={skills} onChange={event => setSkills(event.target.value)} /></div>
            <div><label className="label" htmlFor="experience">Experience level</label><input id="experience" className="field" value={experienceLevel} onChange={event => setExperienceLevel(event.target.value)} /></div>
            <div><label className="label" htmlFor="profile-time-zone">Time zone</label><input id="profile-time-zone" className="field" value={timeZone} onChange={event => setTimeZone(event.target.value)} placeholder="Asia/Kolkata" /></div>
            <div><label className="label" htmlFor="resume">Resume URL</label><input id="resume" type="url" className="field" value={resumeUrl} onChange={event => setResumeUrl(event.target.value)} /></div>
            <div><label className="label" htmlFor="social">Social links (comma separated)</label><input id="social" className="field" value={socialLinks} onChange={event => setSocialLinks(event.target.value)} /></div>
          </div> : <div className="grid gap-3 sm:grid-cols-3">
            <input className="field" aria-label="Industry" placeholder="Industry" value={industry} onChange={event => setIndustry(event.target.value)} />
            <input className="field" aria-label="Company size" placeholder="Company size" value={size} onChange={event => setSize(event.target.value)} />
            <input className="field" aria-label="Website" type="url" placeholder="Website" value={website} onChange={event => setWebsite(event.target.value)} />
          </div>}
          {error && <p role="alert" className="text-sm text-light-error">{error}</p>}
          <button className="pill-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
          <div className="border-t border-light-outline-variant pt-4">
            <h3 className="text-sm font-semibold">Account type</h3>
            <p className="mt-1 text-xs text-light-on-surface-variant">Currently {profile.role === 'APPLICANT' ? 'Applicant' : 'Company'}. If this was assigned incorrectly, you can change it here. Existing posts keep their content.</p>
            <button type="button" disabled={saving} className="pill-secondary mt-3" onClick={() => void changeRole(profile.role === 'APPLICANT' ? 'COMPANY' : 'APPLICANT')}>
              Switch to {profile.role === 'APPLICANT' ? 'Company' : 'Applicant'}
            </button>
          </div>
        </form>}

        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-headline text-2xl">{profile.role === 'APPLICANT' ? 'Published Portfolio Work' : 'Company Posts & Open Roles'}</h2>
            {own && <Link to="/posts/new" className="text-sm text-light-primary">New post</Link>}
          </div>
          <div className="space-y-3">
            {posts.map(post => <article className="card p-5" key={post.id}>
              <span className="text-xs font-semibold text-light-primary">{post.formatLabel || post.kind.replace('_', ' ')}</span>
              <h3 className="mt-1 font-headline text-xl">{post.title}</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{post.body}</p>
              {post.media.find(media => media.kind === 'IMAGE') && <img className="mt-3 max-h-72 w-full rounded object-cover" src={post.media.find(media => media.kind === 'IMAGE')!.url} alt={post.title} />}
              <div className="mt-3 flex flex-wrap gap-2">{post.tags.map(tag => <span className="rounded-full bg-light-surface-container-low px-2 py-1 text-xs" key={tag}>{tag}</span>)}</div>
              {own && <Link to={`/posts/${post.id}/edit`} className="mt-3 inline-block text-sm text-light-primary">Edit</Link>}
            </article>)}
            {!posts.length && <div className="card p-6 text-sm text-light-on-surface-variant">
              <p>No public posts yet. Your profile can show work updates and project notes alongside your resume.</p>
              {own && <Link className="pill-primary mt-4 no-underline" to="/posts/new?example=1">Use a sample post</Link>}
            </div>}
          </div>
        </section>
      </section>
      <aside className="space-y-4 lg:col-span-4">
        <div className="card p-5"><h2 className="font-semibold">{profile.role === 'APPLICANT' ? 'Availability & Role Fit' : 'About this organization'}</h2>
          <p className="mt-3 text-sm">{profile.role === 'APPLICANT' ? profile.applicant.experienceLevel || 'Experience level not listed' : `${profile.company.industry} · ${profile.company.size}`}</p>
        </div>
        <div className="card p-5"><h2 className="font-semibold">OpenLunk connections</h2><Link to="/feed" className="mt-3 block text-sm text-light-primary">Explore the feed →</Link></div>
      </aside>
    </div>
  </main>;
}
