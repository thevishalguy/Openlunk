import { createServer, type Server as HttpServer } from 'node:http';
import { parse as parseCookie } from 'cookie';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents, RoomParticipant, RoomChat } from '@openlunk/shared';
import { db, secret, webOrigin } from './lib.js';
import type { Express } from 'express';

type IO = Server<ClientToServerEvents, ServerToClientEvents>;
let io: IO | undefined;
export const realtime = (): IO | undefined => io;
const admitted = new Map<string, Set<string>>();
const waiting = new Map<string, Set<string>>();
export function attachRealtime(app: Express): HttpServer {
  const server = createServer(app);
  io = new Server<ClientToServerEvents, ServerToClientEvents>(server, { cors: { origin: webOrigin, credentials: true } });
  io.use(async (socket, next) => {
    try { const token = parseCookie(socket.handshake.headers.cookie || '').openlunk_session; const payload = jwt.verify(token || '', secret); if (typeof payload === 'string' || typeof payload.sub !== 'string') throw Error(); const user = await db.user.findUnique({ where: { id: payload.sub } }); if (!user) throw Error(); socket.data.user = { id: user.id, name: user.displayName, role: user.role }; next(); } catch { next(new Error('Sign in required')); }
  });
  io.on('connection', socket => {
    const self = socket.data.user as RoomParticipant & { id: string; name: string };
    socket.join(`user:${self.id}`);
    socket.on('conversation:join', async id => { const c = await db.conversation.findUnique({ where: { id } }); if (c && (c.applicantId === self.id || c.companyId === self.id)) socket.join(`conversation:${id}`); });
    socket.on('room:join', async id => {
      const i = await db.interviewSession.findUnique({ where: { id } });
      if (!i || i.status === 'ENDED' || (i.hostId !== self.id && i.applicantId !== self.id)) { socket.emit('room:error', 'Room unavailable'); return; }
      const participant: RoomParticipant = { userId: self.id, name: self.name, role: self.role };
      if (i.hostId === self.id || admitted.get(id)?.has(self.id)) {
        admitted.set(id, (admitted.get(id) || new Set()).add(self.id)); socket.join(`room:${id}`); socket.data.roomId = id;
        socket.emit('room:admitted', participant); socket.to(`room:${id}`).emit('room:participant-joined', participant); for (const otherId of admitted.get(id) || []) if (otherId !== self.id) { const other = await db.user.findUnique({ where: { id: otherId } }); if (other) socket.emit('room:participant-joined', { userId: otherId, name: other.displayName, role: other.role }); }
        for (const userId of waiting.get(id) || []) { const u = await db.user.findUnique({ where: { id: userId } }); if (u) socket.emit('room:waiting', { userId, name: u.displayName, role: u.role }); }
      } else { waiting.set(id, (waiting.get(id) || new Set()).add(self.id)); socket.join(`waiting:${id}:${self.id}`); io?.to(`user:${i.hostId}`).emit('room:waiting', participant); }
    });
    socket.on('room:admit', async ({ roomId, userId }) => { const i = await db.interviewSession.findUnique({ where: { id: roomId } }); if (!i || i.hostId !== self.id || i.applicantId !== userId || !waiting.get(roomId)?.has(userId)) return; waiting.get(roomId)?.delete(userId); admitted.set(roomId, (admitted.get(roomId) || new Set()).add(userId)); const targets = await io?.in(`waiting:${roomId}:${userId}`).fetchSockets(); for (const target of targets || []) { target.join(`room:${roomId}`); target.data.roomId = roomId; } const user = await db.user.findUnique({ where: { id: userId } }); if (!user) return; const p: RoomParticipant = { userId, name: user.displayName, role: user.role }; io?.to(`waiting:${roomId}:${userId}`).emit('room:admitted', p); io?.to(`user:${i.hostId}`).emit('room:participant-joined', p); io?.to(`user:${userId}`).emit('room:participant-joined', { userId: i.hostId, name: self.name, role: self.role }); });
    socket.on('room:signal', ({ roomId, to, signal }) => { if (socket.data.roomId === roomId && admitted.get(roomId)?.has(self.id) && admitted.get(roomId)?.has(to)) io?.to(`user:${to}`).emit('room:signal', { from: self.id, signal }); });
    socket.on('room:chat', ({ roomId, text }) => { if (socket.data.roomId !== roomId || !text.trim() || text.length > 3000) return; const chat: RoomChat = { id: crypto.randomUUID(), roomId, senderId: self.id, senderName: self.name, text: text.trim(), sentAt: new Date().toISOString() }; io?.to(`room:${roomId}`).emit('room:chat', chat); });
    socket.on('room:reaction', ({ roomId, emoji, raised }) => { if (socket.data.roomId === roomId && emoji.length <= 8) io?.to(`room:${roomId}`).emit('room:reaction', { from: self.id, emoji, raised }); });
    socket.on('room:slide', ({ roomId, index, title, url }) => { if (socket.data.roomId === roomId && Number.isInteger(index) && index >= 0 && title.length <= 150 && url.startsWith('http') && url.length < 2000) socket.to(`room:${roomId}`).emit('room:slide', { from: self.id, index, title, url }); });
    socket.on('room:share', ({ roomId, active }) => { if (socket.data.roomId === roomId && typeof active === 'boolean') socket.to(`room:${roomId}`).emit('room:share', { from: self.id, active }); });
    socket.on('disconnect', () => { const roomId = socket.data.roomId as string | undefined; if (roomId) { admitted.get(roomId)?.delete(self.id); socket.to(`room:${roomId}`).emit('room:participant-left', self.id); } });
  });
  return server;
}

