import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { actor, db, publicUser, requireAuth, secret } from './lib.js';

export const authRouter = Router();
const registration = z.object({ email: z.string().email().max(254), username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/), password: z.string().min(10).max(128), displayName: z.string().trim().min(2).max(100), role: z.enum(['APPLICANT', 'COMPANY']) });
const loginInput = z.object({ identifier: z.string().min(3).max(254).optional(), email: z.string().email().optional(), password: z.string().min(1) });
function setSession(res: import('express').Response, id: string): void {
  res.cookie('openlunk_session', jwt.sign({}, secret, { subject: id, expiresIn: '7d' }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 86400_000, path: '/' });
}
authRouter.post('/register', async (req, res) => {
  const parsed = registration.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const { email, username, password, displayName, role } = parsed.data;
  if (await db.user.findUnique({ where: { email: email.toLowerCase() } })) { res.status(409).json({ error: 'Email already in use' }); return; }
  if (await db.user.findUnique({ where: { username } })) { res.status(409).json({ error: 'Username already in use' }); return; }
  const user = await db.user.create({ data: { email: email.toLowerCase(), username, passwordHash: await bcrypt.hash(password, 12), displayName, role, ...(role === 'APPLICANT' ? { applicantProfile: { create: {} } } : { companyProfile: { create: {} } }) } });
  setSession(res, user.id); res.status(201).json(publicUser(user));
});
authRouter.post('/login', async (req, res) => {
  const parsed = loginInput.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid credentials' }); return; }
  const identifier = (parsed.data.identifier || parsed.data.email || '').trim().toLowerCase().replace(/^@/, '');
  const user = identifier.includes('@') ? await db.user.findUnique({ where: { email: identifier } }) : await db.user.findUnique({ where: { username: identifier } });
  if (!user || !await bcrypt.compare(parsed.data.password, user.passwordHash)) { res.status(401).json({ error: 'Invalid credentials' }); return; }
  setSession(res, user.id); res.json(publicUser(user));
});
authRouter.get('/me', requireAuth, (req, res) => { res.json(publicUser(actor(req))); });
authRouter.post('/logout', (_req, res) => { res.clearCookie('openlunk_session', { path: '/' }); res.status(204).end(); });
