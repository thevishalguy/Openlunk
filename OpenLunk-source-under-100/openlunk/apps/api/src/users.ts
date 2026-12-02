import { Router } from 'express';
import { actor, db, requireAuth } from './lib.js';
export const usersRouter = Router();
usersRouter.use(requireAuth);
const result = (u: { id: string; username: string | null; displayName: string; role: 'APPLICANT' | 'COMPANY'; avatarUrl: string | null }) => ({ id: u.id, username: u.username!, displayName: u.displayName, role: u.role, avatarUrl: u.avatarUrl });
usersRouter.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().replace(/^@/, '').slice(0, 100) : '';
  if (q.length < 2) { res.json([]); return; }
  const role = req.query.role === 'APPLICANT' || req.query.role === 'COMPANY' ? req.query.role : undefined;
  const candidateSearch = req.query.candidates === 'true' && actor(req).role === 'COMPANY';
  const users = await db.user.findMany({
    where: {
      role: candidateSearch ? 'APPLICANT' : role,
      OR: [
        { username: { contains: q } },
        { displayName: { contains: q } },
        ...(candidateSearch ? [
          { email: { contains: q } },
          { applications: { some: { post: { authorId: actor(req).id, title: { contains: q } } } } }
        ] : [])
      ]
    },
    select: {
      id: true, username: true, displayName: true, role: true, avatarUrl: true,
      applications: { where: { post: { authorId: actor(req).id } }, select: { post: { select: { title: true } } }, take: 3 },
      applicantProfile: { select: { timeZone: true } }
    },
    take: 10,
    orderBy: { username: 'asc' }
  });
  res.json(users.filter(u => u.username).map(u => ({ ...result(u), appliedRoles: u.applications.map(a => a.post.title), timeZone: u.applicantProfile?.timeZone })));
});
usersRouter.get('/:username', async (req, res) => {
  const user = await db.user.findUnique({ where: { username: req.params.username.toLowerCase().replace(/^@/, '') }, select: { id: true, username: true, displayName: true, role: true, avatarUrl: true } });
  if (!user?.username) { res.status(404).json({ error: 'Username not found' }); return; }
  res.json(result(user));
});
