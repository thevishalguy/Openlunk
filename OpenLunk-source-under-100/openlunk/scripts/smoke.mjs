import { existsSync, readFileSync } from 'node:fs';
const ports = existsSync('.dev-ports.json') ? JSON.parse(readFileSync('.dev-ports.json', 'utf8')) : { apiPort: 3001, webPort: 5173 };
const base = `http://localhost:${ports.apiPort}/api`;
async function request(path, options = {}, cookie = '') {
  const response = await fetch(base + path, { ...options, headers: { Origin: `http://localhost:${ports.webPort}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) } });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw Error(`${path}: ${response.status} ${JSON.stringify(body)}`);
  return { body, cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie };
}
const health = (await request('/health')).body;
const applicant = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'maya@example.test', password: 'OpenLunkDemo2026!' }) });
const company = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'team@linearity.example.test', password: 'OpenLunkDemo2026!' }) });
const posts = (await request('/posts?authorRole=COMPANY', {}, applicant.cookie)).body;
const conversation = (await request('/conversations', { method: 'POST', body: JSON.stringify({ otherUserId: applicant.body.id }) }, company.cookie)).body;
const offer = (await request(`/conversations/${conversation.id}/offers`, { method: 'POST', body: JSON.stringify({ roleTitle: 'Staff Product Designer', compensation: '$185,000/yr', jobType: 'Full-time · Remote', message: 'Let us discuss the role.' }) }, company.cookie)).body;
const interview = (await request(`/conversations/${conversation.id}/interviews`, { method: 'POST', body: JSON.stringify({ title: 'Portfolio Walkthrough' }) }, company.cookie)).body;
const room = (await request(`/interviews/${interview.id}`, {}, applicant.cookie)).body;
console.log(JSON.stringify({ health: health.ok, applicant: applicant.body.role, company: company.body.role, companyPosts: posts.length, conversation: conversation.id, offer: offer.status, room: room.roomPath }));
