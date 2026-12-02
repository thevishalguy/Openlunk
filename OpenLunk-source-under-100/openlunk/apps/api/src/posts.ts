import { Router } from 'express';
import { z } from 'zod';
import { actor, db, postDto, postInclude, commentDto, requireAuth, optionalAuth, maybeActor } from './lib.js';

export const postsRouter = Router();
postsRouter.use((req, res, next) => req.method === 'GET' && req.path !== '/mine' ? void optionalAuth(req, res, next) : void requireAuth(req, res, next));
const postInput = z.object({ kind: z.enum(['PORTFOLIO', 'JOB', 'UPDATE', 'CULTURE', 'CHALLENGE']), formatLabel: z.string().trim().min(2).max(60).default('Post'), title: z.string().trim().min(3).max(180), body: z.string().trim().min(1).max(10000), codeSnippet: z.string().max(20000).nullable().optional(), tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]), projectUrl: z.string().url().max(2000).nullable().optional(), location: z.string().max(100).nullable().optional(), remote: z.boolean().default(false), compensationMin: z.number().int().nonnegative().nullable().optional(), compensationMax: z.number().int().nonnegative().nullable().optional(), currency: z.string().length(3).nullable().optional(), published: z.boolean().default(true), media: z.array(z.object({ kind: z.enum(['IMAGE', 'VIDEO', 'DOCUMENT', 'CODE']), url: z.string().url(), name: z.string().max(160) })).max(8).default([]) });
function allowed(role: string, kind: string): boolean { return role === 'APPLICANT' ? kind === 'PORTFOLIO' : kind !== 'PORTFOLIO'; }
postsRouter.get('/', async (req, res) => {
  const role = req.query.authorRole === 'COMPANY' ? 'COMPANY' : req.query.authorRole === 'APPLICANT' ? 'APPLICANT' : undefined;
  const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 100) : '';
  const skill = typeof req.query.skill === 'string' ? req.query.skill.slice(0, 40) : '';
  const authorId = typeof req.query.authorId === 'string' ? req.query.authorId : undefined;
  const posts = await db.post.findMany({ where: { published: true, archived: false, authorId, author: role ? { role } : undefined, OR: q ? [{ title: { contains: q } }, { body: { contains: q } }, { tagsJson: { contains: q } }] : undefined, tagsJson: skill ? { contains: skill } : undefined }, include: postInclude, orderBy: { createdAt: 'desc' }, take: 50 });
  res.json(posts.map(p => postDto(p, maybeActor(req)?.id || '')));
});
postsRouter.get('/mine', async (req, res) => { const posts = await db.post.findMany({ where: { authorId: actor(req).id }, include: postInclude, orderBy: { createdAt: 'desc' } }); res.json(posts.map(p => postDto(p, actor(req).id))); });
postsRouter.get('/:id', async (req, res) => { const p = await db.post.findUnique({ where: { id: req.params.id }, include: postInclude }); if (!p || ((!p.published || p.archived) && p.authorId !== maybeActor(req)?.id)) { res.status(404).end(); return; } res.json(postDto(p, maybeActor(req)?.id || '')); });
postsRouter.post('/:id/view', async (req, res) => { const p = await db.post.findUnique({ where: { id: req.params.id } }); if (!p?.published || p.archived) { res.status(404).end(); return; } await db.postView.upsert({ where: { postId_userId: { postId: p.id, userId: actor(req).id } }, create: { postId: p.id, userId: actor(req).id }, update: {} }); res.status(204).end(); });
postsRouter.post('/:id/click', async (req, res) => { const p = await db.post.findUnique({ where: { id: req.params.id } }); if (!p?.published || p.archived) { res.status(404).end(); return; } await db.post.update({ where: { id: p.id }, data: { clickCount: { increment: 1 } } }); res.status(204).end(); });
postsRouter.patch('/:id/state', async (req, res) => { const p = await db.post.findUnique({ where: { id: req.params.id } }); if (!p || p.authorId !== actor(req).id) { res.status(404).end(); return; } const parsed = z.object({ action: z.enum(['draft', 'publish', 'archive', 'restore', 'close', 'reopen']) }).safeParse(req.body); if (!parsed.success) { res.status(400).end(); return; } const data = ({ draft: { published: false }, publish: { published: true, archived: false }, archive: { archived: true }, restore: { archived: false }, close: { closed: true }, reopen: { closed: false } })[parsed.data.action]; const updated = await db.post.update({ where: { id: p.id }, data, include: postInclude }); res.json(postDto(updated, actor(req).id)); });
postsRouter.post('/', async (req, res) => {
  const parsed = postInput.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  if (!allowed(actor(req).role, parsed.data.kind)) { res.status(403).json({ error: 'Post type is not available for this role' }); return; }
  const { tags, media, ...rest } = parsed.data;
  const post = await db.post.create({ data: { ...rest, authorId: actor(req).id, tagsJson: JSON.stringify(tags), media: { create: media } }, include: postInclude });
  res.status(201).json(postDto(post, actor(req).id));
});
postsRouter.put('/:id', async (req, res) => {
  const old = await db.post.findUnique({ where: { id: req.params.id } });
  if (!old) { res.status(404).json({ error: 'Post not found' }); return; }
  if (old.authorId !== actor(req).id) { res.status(403).json({ error: 'Not your post' }); return; }
  const parsed = postInput.safeParse(req.body);
  if (!parsed.success || !allowed(actor(req).role, parsed.data.kind)) { res.status(400).json({ error: 'Invalid post' }); return; }
  const { tags, media, ...rest } = parsed.data;
  const post = await db.post.update({ where: { id: old.id }, data: { ...rest, tagsJson: JSON.stringify(tags), media: { deleteMany: {}, create: media } }, include: postInclude });
  res.json(postDto(post, actor(req).id));
});
postsRouter.delete('/:id', async (req, res) => { const p = await db.post.findUnique({ where: { id: req.params.id } }); if (!p) { res.status(404).end(); return; } if (p.authorId !== actor(req).id) { res.status(403).end(); return; } await db.post.delete({ where: { id: p.id } }); res.status(204).end(); });
postsRouter.post('/:id/engagement', async (req, res) => {
  const parsed = z.object({ kind: z.enum(['LIKE', 'BOOKMARK']) }).safeParse(req.body);
  if (!parsed.success) { res.status(400).end(); return; }
  const post = await db.post.findUnique({ where: { id: req.params.id } }); if (!post || !post.published) { res.status(404).end(); return; }
  const where = { postId_userId_kind: { postId: post.id, userId: actor(req).id, kind: parsed.data.kind } } as const;
  const existing = await db.engagement.findUnique({ where });
  if (existing) await db.engagement.delete({ where }); else await db.engagement.create({ data: { postId: post.id, userId: actor(req).id, kind: parsed.data.kind } });
  res.json({ active: !existing });
});
postsRouter.get('/:id/comments', async (req, res) => { const comments = await db.comment.findMany({ where: { postId: req.params.id }, include: { author: true }, orderBy: { createdAt: 'asc' } }); res.json(comments.map(commentDto)); });
postsRouter.post('/:id/comments', async (req, res) => { const parsed = z.object({ body: z.string().trim().min(1).max(2000) }).safeParse(req.body); if (!parsed.success) { res.status(400).end(); return; } const post = await db.post.findUnique({ where: { id: req.params.id } }); if (!post?.published) { res.status(404).end(); return; } const comment = await db.comment.create({ data: { postId: post.id, authorId: actor(req).id, body: parsed.data.body }, include: { author: true } }); res.status(201).json(commentDto(comment)); });
postsRouter.post('/:id/apply', async (req, res) => { if (actor(req).role !== 'APPLICANT') { res.status(403).end(); return; } const post = await db.post.findUnique({ where: { id: req.params.id } }); if (!post?.published || post.archived || post.closed || post.kind !== 'JOB') { res.status(404).end(); return; } const noteParsed = z.string().max(2000).safeParse(req.body?.note ?? ''); if (!noteParsed.success) { res.status(400).json({ error: 'Invalid note' }); return; } const note = noteParsed.data; const application = await db.application.upsert({ where: { postId_applicantId: { postId: post.id, applicantId: actor(req).id } }, update: { note }, create: { postId: post.id, applicantId: actor(req).id, note, status: 'APPLIED' } }); res.status(201).json(application); });

