import { Router } from 'express';
import { actor, db, interviewDto, requireAuth } from './lib.js';
export const interviewsRouter = Router();
interviewsRouter.use(requireAuth);
interviewsRouter.get('/', async (req, res) => { const id = actor(req).id; const rows = await db.interviewSession.findMany({ where: { OR: [{ hostId: id }, { applicantId: id }] }, orderBy: { createdAt: 'desc' } }); res.json(rows.map(interviewDto)); });
interviewsRouter.get('/:id', async (req, res) => { const i = await db.interviewSession.findUnique({ where: { id: req.params.id } }); if (!i || (i.hostId !== actor(req).id && i.applicantId !== actor(req).id)) { res.status(404).end(); return; } res.json(interviewDto(i)); });
interviewsRouter.post('/:id/end', async (req, res) => { const i = await db.interviewSession.findUnique({ where: { id: req.params.id } }); if (!i || i.hostId !== actor(req).id) { res.status(403).end(); return; } res.json(interviewDto(await db.interviewSession.update({ where: { id: i.id }, data: { status: 'ENDED' } }))); });
