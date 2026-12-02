import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Conversation, UserSearchResult } from '@openlunk/shared';
import { api, json } from '../api';
import { UsernamePicker } from '../UsernamePicker';
import { PageTitle } from '../ui';
export function NewMessagePage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  async function select(applicant: UserSearchResult) {
    try {
      const conversation = await api<Conversation>('/conversations', { method: 'POST', body: json({ otherUserId: applicant.id }) });
      navigate(`/messages?conversation=${conversation.id}`);
    } catch (cause) { setError(String(cause)); }
  }
  return <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6"><PageTitle eyebrow="Messages" title="Message an applicant" /><div className="card space-y-4 p-6"><label className="label">Select an applicant by username</label><UsernamePicker role="APPLICANT" placeholder="Search applicant username" onSelect={select} /><p className="text-sm text-light-on-surface-variant">Choose a matching username to open a private conversation.</p>{error && <p role="alert" className="text-sm text-light-error">{error}</p>}</div></main>;
}
