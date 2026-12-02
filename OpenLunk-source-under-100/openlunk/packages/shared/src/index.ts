export type Role = 'APPLICANT' | 'COMPANY';
export type PostKind = 'PORTFOLIO' | 'JOB' | 'UPDATE' | 'CULTURE' | 'CHALLENGE';
export type OfferStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'DISCUSSING';
export type InterviewStatus = 'SCHEDULED' | 'LIVE' | 'ENDED';
export type MediaKind = 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'CODE';

export interface User { id: string; email: string; username: string | null; role: Role; displayName: string; avatarUrl?: string | null; createdAt: string; }
export interface UserSearchResult { id: string; username: string; displayName: string; role: Role; avatarUrl?: string | null; appliedRoles?: string[]; timeZone?: string | null; }
export interface ApplicantProfile { id: string; userId: string; bio: string; skills: string[]; resumeUrl?: string | null; socialLinks: string[]; experienceLevel?: string | null; timeZone?: string | null; }
export interface CompanyProfile { id: string; userId: string; overview: string; industry: string; size: string; website?: string | null; verified: boolean; }
export type Profile = { role: 'APPLICANT'; user: Omit<User, 'email'>; applicant: ApplicantProfile } | { role: 'COMPANY'; user: Omit<User, 'email'>; company: CompanyProfile };
export interface PostMedia { id: string; kind: MediaKind; url: string; name: string; }
export interface Post { id: string; authorId: string; authorName: string; authorAvatarUrl?: string | null; authorRole: Role; kind: PostKind; formatLabel: string; title: string; body: string; codeSnippet?: string | null; tags: string[]; media: PostMedia[]; projectUrl?: string | null; location?: string | null; remote: boolean; compensationMin?: number | null; compensationMax?: number | null; currency?: string | null; published: boolean; archived: boolean; closed: boolean; viewCount: number; clickCount: number; applicationCount: number; createdAt: string; likeCount: number; commentCount: number; bookmarked: boolean; liked: boolean; }
export interface Engagement { id: string; postId: string; userId: string; kind: 'LIKE' | 'BOOKMARK'; createdAt: string; }
export interface Comment { id: string; postId: string; authorId: string; authorName: string; body: string; createdAt: string; }
export interface Conversation { id: string; applicantId: string; companyId: string; otherName: string; otherAvatarUrl?: string | null; lastMessage?: string | null; unreadCount: number; updatedAt: string; }
export interface Message { id: string; conversationId: string; senderId: string; kind: 'TEXT' | 'OFFER' | 'INTERVIEW' | 'FILE'; body: string; fileUrl?: string | null; offerId?: string | null; interviewId?: string | null; createdAt: string; }
export interface JobOffer { id: string; conversationId: string; companyId: string; applicantId: string; roleTitle: string; compensation: string; jobType: string; message: string; status: OfferStatus; createdAt: string; }
export interface InterviewSession { id: string; conversationId: string; hostId: string; applicantId: string; title: string; startsAt?: string | null; timeZone?: string | null; status: InterviewStatus; roomPath: string; createdAt: string; }
export type ApplicationStatus = 'APPLIED' | 'SHORTLISTED' | 'INTERVIEWING' | 'OFFER';
export interface Application { id: string; postId: string; applicantId: string; note: string; status: ApplicationStatus; createdAt: string; postTitle?: string; applicantName?: string; applicantUsername?: string | null; notes?: CandidateNote[]; }
export interface CandidateNote { id: string; applicationId: string; authorId: string; body: string; createdAt: string; }
export interface RoomParticipant { userId: string; name: string; role: Role; }
export interface RoomChat { id: string; roomId: string; senderId: string; senderName: string; text: string; sentAt: string; }
export type RoomSignal = { type: 'offer' | 'answer'; sdp: string } | { type: 'ice'; candidate: RTCIceCandidateInitLike };
export interface RTCIceCandidateInitLike { candidate: string; sdpMid?: string | null; sdpMLineIndex?: number | null; usernameFragment?: string | null; }

export interface ServerToClientEvents {
  'message:new': (message: Message) => void;
  'offer:updated': (offer: JobOffer) => void;
  'interview:created': (interview: InterviewSession) => void;
  'room:waiting': (participant: RoomParticipant) => void;
  'room:admitted': (participant: RoomParticipant) => void;
  'room:participant-joined': (participant: RoomParticipant) => void;
  'room:participant-left': (userId: string) => void;
  'room:signal': (payload: { from: string; signal: RoomSignal }) => void;
  'room:chat': (chat: RoomChat) => void;
  'room:reaction': (payload: { from: string; emoji: string; raised: boolean }) => void;
  'room:slide': (payload: { from: string; index: number; title: string; url: string }) => void;
  'room:share': (payload: { from: string; active: boolean }) => void;
  'room:error': (message: string) => void;
}
export interface ClientToServerEvents {
  'conversation:join': (conversationId: string) => void;
  'room:join': (roomId: string) => void;
  'room:admit': (payload: { roomId: string; userId: string }) => void;
  'room:signal': (payload: { roomId: string; to: string; signal: RoomSignal }) => void;
  'room:chat': (payload: { roomId: string; text: string }) => void;
  'room:reaction': (payload: { roomId: string; emoji: string; raised: boolean }) => void;
  'room:slide': (payload: { roomId: string; index: number; title: string; url: string }) => void;
  'room:share': (payload: { roomId: string; active: boolean }) => void;
}
export * from './notifications.js';
