import './config.js';
import { PrismaClient, type User as DbUser, type Post as DbPost, type PostMedia as DbPostMedia, type Engagement as DbEngagement, type Comment as DbComment, type Conversation as DbConversation, type Message as DbMessage, type JobOffer as DbJobOffer, type InterviewSession as DbInterview } from '@prisma/client';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { User, Post, Message, JobOffer, InterviewSession, Comment, Conversation } from '@openlunk/shared';

export const db = new PrismaClient();
export const secret = process.env.JWT_SECRET || 'development-only-change-this-secret-now';
if (process.env.NODE_ENV === 'production' && (secret.length < 32 || secret === 'replace-with-at-least-32-random-characters')) throw new Error('Set a unique JWT_SECRET of at least 32 characters');
export const webOrigin = process.env.WEB_ORIGIN || 'http://localhost:5173';
export const publicUser = (u: DbUser): User => ({ id: u.id, email: u.email, username: u.username, role: u.role, displayName: u.displayName, avatarUrl: u.avatarUrl, createdAt: u.createdAt.toISOString() });
export const profileUser = (u: DbUser): Omit<User, 'email'> => ({ id: u.id, username: u.username, role: u.role, displayName: u.displayName, avatarUrl: u.avatarUrl, createdAt: u.createdAt.toISOString() });
export type AuthedRequest = Request & { actor: DbUser };
export const actor = (req: Request): DbUser => (req as AuthedRequest).actor;
export const maybeActor = (req: Request): DbUser | undefined => (req as Partial<AuthedRequest>).actor;
export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try { const token = req.cookies?.openlunk_session as string | undefined; if (token) { const decoded = jwt.verify(token, secret); if (typeof decoded !== 'string' && typeof decoded.sub === 'string') { const user = await db.user.findUnique({ where: { id: decoded.sub } }); if (user) (req as AuthedRequest).actor = user; } } } catch { /* anonymous visitor */ }
  next();
}
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.cookies?.openlunk_session as string | undefined;
    if (!token) { res.status(401).json({ error: 'Sign in required' }); return; }
    const decoded = jwt.verify(token, secret);
    if (typeof decoded === 'string' || typeof decoded.sub !== 'string') throw new Error('Invalid session');
    const user = await db.user.findUnique({ where: { id: decoded.sub } });
    if (!user) { res.status(401).json({ error: 'Session expired' }); return; }
    (req as AuthedRequest).actor = user;
    next();
  } catch { res.status(401).json({ error: 'Invalid session' }); }
}
export function sameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) { next(); return; }
  const origin = req.headers.origin;
  if (origin && origin !== webOrigin) { res.status(403).json({ error: 'Invalid origin' }); return; }
  next();
}
export function member(c: Pick<DbConversation, 'applicantId' | 'companyId'>, userId: string): boolean { return c.applicantId === userId || c.companyId === userId; }
export function postDto(p: DbPost & { author: DbUser; media: DbPostMedia[]; engagements: DbEngagement[]; comments: DbComment[]; _count: { views: number; applications: number } }, viewerId: string): Post {
  return { id: p.id, authorId: p.authorId, authorName: p.author.displayName, authorAvatarUrl: p.author.avatarUrl, authorRole: p.author.role, kind: p.kind, formatLabel: p.formatLabel, title: p.title, body: p.body, codeSnippet: p.codeSnippet, tags: JSON.parse(p.tagsJson) as string[], media: p.media.map(m => ({ id: m.id, kind: m.kind, url: m.url, name: m.name })), projectUrl: p.projectUrl, location: p.location, remote: p.remote, compensationMin: p.compensationMin, compensationMax: p.compensationMax, currency: p.currency, published: p.published, archived: p.archived, closed: p.closed, viewCount: p._count.views, clickCount: p.clickCount, applicationCount: p._count.applications, createdAt: p.createdAt.toISOString(), likeCount: p.engagements.filter(e => e.kind === 'LIKE').length, commentCount: p.comments.length, liked: p.engagements.some(e => e.kind === 'LIKE' && e.userId === viewerId), bookmarked: p.engagements.some(e => e.kind === 'BOOKMARK' && e.userId === viewerId) };
}
export const postInclude = { author: true, media: true, engagements: true, comments: true, _count: { select: { views: true, applications: true } } } as const;
export const messageDto = (m: DbMessage): Message => ({ id: m.id, conversationId: m.conversationId, senderId: m.senderId, kind: m.kind, body: m.body, fileUrl: m.fileUrl, offerId: m.offerId, interviewId: m.interviewId, createdAt: m.createdAt.toISOString() });
export const offerDto = (o: DbJobOffer): JobOffer => ({ id: o.id, conversationId: o.conversationId, companyId: o.companyId, applicantId: o.applicantId, roleTitle: o.roleTitle, compensation: o.compensation, jobType: o.jobType, message: o.message, status: o.status, createdAt: o.createdAt.toISOString() });
export const interviewDto = (i: DbInterview): InterviewSession => ({ id: i.id, conversationId: i.conversationId, hostId: i.hostId, applicantId: i.applicantId, title: i.title, startsAt: i.startsAt?.toISOString(), timeZone: i.timeZone, status: i.status, roomPath: `/interviews/${i.id}`, createdAt: i.createdAt.toISOString() });
export const commentDto = (c: DbComment & { author: DbUser }): Comment => ({ id: c.id, postId: c.postId, authorId: c.authorId, authorName: c.author.displayName, body: c.body, createdAt: c.createdAt.toISOString() });
export const conversationDto = (c: DbConversation & { applicant: DbUser; company: DbUser; messages: DbMessage[]; _count?: { messages: number } }, viewerId: string): Conversation => ({ id: c.id, applicantId: c.applicantId, companyId: c.companyId, otherName: viewerId === c.applicantId ? c.company.displayName : c.applicant.displayName, otherAvatarUrl: viewerId === c.applicantId ? c.company.avatarUrl : c.applicant.avatarUrl, lastMessage: c.messages[0]?.body, unreadCount: c._count?.messages ?? 0, updatedAt: c.updatedAt.toISOString() });
