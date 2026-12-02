import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { actor, db, profileUser, publicUser, requireAuth } from './lib.js';

export const profilesRouter = Router();

const applicantInput = z.object({
  bio: z.string().max(3000),
  skills: z.array(z.string().max(40)).max(30),
  resumeUrl: z.string().url().nullable().optional(),
  socialLinks: z.array(z.string().url()).max(8),
  experienceLevel: z.string().max(50).nullable().optional(),
  timeZone: z.string().max(100).nullable().optional(),
});
const companyInput = z.object({
  overview: z.string().max(5000),
  industry: z.string().max(100),
  size: z.string().max(50),
  website: z.string().url().nullable().optional(),
});

async function readProfile(id: string) {
  const user = await db.user.findUnique({
    where: { id },
    include: { applicantProfile: true, companyProfile: true },
  });
  if (!user) return null;
  if (user.role === 'APPLICANT' && user.applicantProfile) {
    const profile = user.applicantProfile;
    return {
      role: 'APPLICANT' as const,
      user: profileUser(user),
      applicant: {
        id: profile.id,
        userId: user.id,
        bio: profile.bio,
        skills: JSON.parse(profile.skillsJson) as string[],
        resumeUrl: profile.resumeUrl,
        socialLinks: JSON.parse(profile.socialLinksJson) as string[],
        experienceLevel: profile.experienceLevel,
        timeZone: profile.timeZone,
      },
    };
  }
  if (user.role === 'COMPANY' && user.companyProfile) {
    const profile = user.companyProfile;
    return {
      role: 'COMPANY' as const,
      user: profileUser(user),
      company: {
        id: profile.id,
        userId: user.id,
        overview: profile.overview,
        industry: profile.industry,
        size: profile.size,
        website: profile.website,
        verified: profile.verified,
      },
    };
  }
  return null;
}

profilesRouter.get('/me', requireAuth, async (req, res) => {
  res.json(await readProfile(actor(req).id));
});

profilesRouter.patch('/me', requireAuth, async (req, res) => {
  const user = actor(req);
  if (user.role === 'APPLICANT') {
    const parsed = applicantInput.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
    if (parsed.data.timeZone) {
      try { new Intl.DateTimeFormat('en', { timeZone: parsed.data.timeZone }); }
      catch { res.status(400).json({ error: 'Invalid time zone' }); return; }
    }
    const { skills, socialLinks, ...rest } = parsed.data;
    await db.applicantProfile.update({
      where: { userId: user.id },
      data: { ...rest, skillsJson: JSON.stringify(skills), socialLinksJson: JSON.stringify(socialLinks) },
    });
  } else {
    const parsed = companyInput.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
    await db.companyProfile.update({ where: { userId: user.id }, data: parsed.data });
  }
  res.json(await readProfile(user.id));
});

const uploadDir = fileURLToPath(new URL('../uploads/', import.meta.url));
mkdirSync(uploadDir, { recursive: true });
const extensions: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, callback) => callback(null, `${actor(req).id}-${randomUUID()}${extensions[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => callback(null, file.mimetype in extensions),
});

profilesRouter.post('/me/avatar', requireAuth, avatarUpload.single('file'), async (req, res) => {
  if (!req.file) { res.status(400).json({ error: 'Choose a JPG, PNG, or WebP image up to 5 MB' }); return; }
  const avatarUrl = `${req.protocol}://${req.get('host')}/uploads/${encodeURIComponent(req.file.filename)}`;
  const user = await db.user.update({ where: { id: actor(req).id }, data: { avatarUrl } });
  res.json(publicUser(user));
});

profilesRouter.patch('/me/role', requireAuth, async (req, res) => {
  const parsed = z.object({ role: z.enum(['APPLICANT', 'COMPANY']) }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Choose Applicant or Company' }); return; }
  const user = actor(req);
  if (parsed.data.role === user.role) { res.json(publicUser(user)); return; }
  const conversations = await db.conversation.count({
    where: { OR: [{ applicantId: user.id }, { companyId: user.id }] },
  });
  if (conversations > 0) {
    res.status(409).json({ error: 'Account type cannot be changed while conversations are attached to this account' });
    return;
  }
  const updated = await db.$transaction(async tx => {
    if (parsed.data.role === 'APPLICANT') {
      await tx.applicantProfile.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
      await tx.post.updateMany({ where: { authorId: user.id }, data: { kind: 'PORTFOLIO' } });
    } else {
      await tx.companyProfile.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
      await tx.post.updateMany({ where: { authorId: user.id }, data: { kind: 'UPDATE' } });
    }
    return tx.user.update({ where: { id: user.id }, data: { role: parsed.data.role } });
  });
  res.json(publicUser(updated));
});

profilesRouter.get('/:id', async (req, res) => {
  const profile = await readProfile(req.params.id);
  if (!profile) { res.status(404).end(); return; }
  res.json(profile);
});
